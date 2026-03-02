import Event from "../models/Event.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import dayjs from "dayjs";

// Helper function for error responses
const sendError = (res, statusCode, message, details = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(details && { details }),
  });
};

// Helper function for success responses
const sendSuccess = (res, statusCode, message, data = null) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(data && { data }),
  });
};

// Validate time format (HH:MM)
const isValidTime = (time) => {
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
};

// Validate if members exist
const validateMembers = async (memberIds) => {
  if (!memberIds || memberIds.length === 0) return [];

  const uniqueIds = [...new Set(memberIds)];
  const validIds = uniqueIds.filter((id) =>
    mongoose.Types.ObjectId.isValid(id),
  );

  if (validIds.length !== uniqueIds.length) {
    throw new Error("Invalid member IDs provided");
  }

  const users = await User.find({ _id: { $in: validIds } });

  if (users.length !== validIds.length) {
    throw new Error("Some members not found");
  }

  return validIds;
};

// Validate date range (startDate and endDate)
// Uses noon UTC (T12:00:00Z) to prevent timezone rollover issues
// e.g., "2024-02-08" at UTC midnight becomes Feb 7th in US timezones
// but "2024-02-08T12:00:00Z" stays Feb 8th in all timezones (UTC-12 to UTC+14)
const validateDateRange = (startDate, endDate) => {
  // Append T12:00:00Z if only date string provided (YYYY-MM-DD)
  const startStr = String(startDate).includes("T")
    ? startDate
    : `${startDate}T12:00:00Z`;
  const endStr = String(endDate).includes("T")
    ? endDate
    : `${endDate}T12:00:00Z`;

  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()))
    return { valid: false, error: "Invalid start date" };
  if (isNaN(end.getTime())) return { valid: false, error: "Invalid end date" };
  if (end < start)
    return { valid: false, error: "End date cannot be before start date" };
  return { valid: true, start, end };
};

/**
 * CREATE EVENT
 * POST /api/events
 */
// export const createEvent = async (req, res) => {
//   console.log("REQQ BODYY ::", req?.body);
//   try {
//     const {
//       title,
//       note,
//       category,
//       location,
//       startDate,
//       endDate,
//       eventDate,
//       time,
//       members,
//     } = req.body;
//     const createdBy = req.userId; // Assuming user ID from auth middleware

//     // Validation - support both new (startDate/endDate) and legacy (eventDate) formats
//     const hasDateRange = startDate !== undefined;
//     const hasLegacyDate = eventDate !== undefined;

//     if (
//       !title ||
//       !category ||
//       !location ||
//       (!hasDateRange && !hasLegacyDate) ||
//       !time
//     ) {
//       return sendError(res, 400, "Missing required fields", {
//         required: [
//           "title",
//           "category",
//           "location",
//           "startDate (or eventDate)",
//           "time",
//         ],
//       });
//     }

//     if (!time.from || !time.to) {
//       return sendError(res, 400, "Time range is required", {
//         required: ["time.from", "time.to"],
//       });
//     }

//     if (!isValidTime(time.from) || !isValidTime(time.to)) {
//       return sendError(res, 400, "Invalid time format. Use HH:MM format");
//     }

//     // Validate date range
//     let startDateObj, endDateObj, eventDateObj;

//     if (hasDateRange) {
//       // New format: startDate and endDate provided
//       const finalEndDate = endDate || startDate; // Default endDate to startDate for single-day events
//       const dateValidation = validateDateRange(startDate, finalEndDate);
//       if (!dateValidation.valid) {
//         return sendError(res, 400, dateValidation.error);
//       }
//       startDateObj = dateValidation.start;
//       endDateObj = dateValidation.end;
//       eventDateObj = startDateObj; // For backward compatibility
//     } else {
//       // Legacy format: only eventDate provided
//       eventDateObj = new Date(eventDate);
//       if (isNaN(eventDateObj.getTime())) {
//         return sendError(res, 400, "Invalid event date");
//       }
//       startDateObj = eventDateObj;
//       endDateObj = eventDateObj;
//     }

//     // Validate members if provided
//     let validatedMembers = [];
//     if (members && members.length > 0) {
//       try {
//         validatedMembers = await validateMembers(members);
//       } catch (error) {
//         return sendError(res, 400, error.message);
//       }
//     }

//     // Create event
//     const event = new Event({
//       title,
//       note,
//       category,
//       location,
//       startDate: startDateObj,
//       endDate: endDateObj,
//       eventDate: eventDateObj, // Keep for backward compatibility
//       time: {
//         from: time.from,
//         to: time.to,
//       },
//       members: validatedMembers,
//       createdBy,
//     });

//     await event.save();

//     // Populate members and createdBy
//     await event.populate([
//       { path: "members", select: "name email avatar" },
//       { path: "createdBy", select: "name email avatar" },
//     ]);

//     return sendSuccess(res, 201, "Event created successfully", { event });
//   } catch (error) {
//     console.error("Create Event Error:", error);

//     if (error.name === "ValidationError") {
//       const messages = Object.values(error.errors).map((err) => err.message);
//       return sendError(res, 400, "Validation failed", { errors: messages });
//     }

//     return sendError(res, 500, "Failed to create event", {
//       error: error.message,
//     });
//   }
// };

export const createEvent = async (req, res) => {
  try {
    const {
      title,
      note,
      category,
      location,
      startDate,
      endDate,
      eventDate, // legacy
      time,
      members,
    } = req.body;

    const createdBy = req.userId;

    const hasDateRange = startDate !== undefined;
    const hasLegacyDate = eventDate !== undefined;

    /* -------------------- Validation -------------------- */
    if (
      !title ||
      !category ||
      !location ||
      (!hasDateRange && !hasLegacyDate) ||
      !time
    ) {
      return sendError(res, 400, "Missing required fields", {
        required: [
          "title",
          "category",
          "location",
          "startDate (or eventDate)",
          "time.from",
          "time.to",
        ],
      });
    }

    if (!time.from || !time.to) {
      return sendError(res, 400, "Time range is required");
    }

    if (!isValidTime(time.from) || !isValidTime(time.to)) {
      return sendError(res, 400, "Invalid time format (HH:MM)");
    }

    /* -------------------- Date Handling -------------------- */
    let startDateObj, endDateObj, eventDateObj;

    if (hasDateRange) {
      const finalEndDate = endDate || startDate;
      const validation = validateDateRange(startDate, finalEndDate);

      if (!validation.valid) {
        return sendError(res, 400, validation.error);
      }

      startDateObj = validation.start;
      endDateObj = validation.end;
      eventDateObj = startDateObj;
    } else {
      // Legacy format: only eventDate provided
      // Use noon UTC to prevent timezone rollover
      const eventDateStr = String(eventDate).includes("T")
        ? eventDate
        : `${eventDate}T12:00:00Z`;
      eventDateObj = new Date(eventDateStr);
      if (isNaN(eventDateObj.getTime())) {
        return sendError(res, 400, "Invalid event date");
      }
      startDateObj = eventDateObj;
      endDateObj = eventDateObj;
    }

    // if (!legacyDate.isValid()) {
    //   return sendError(res, 400, "Invalid eventDate");
    // }

    // startDateObj = legacyDate.toDate();
    // endDateObj = legacyDate.endOf("day").toDate();
    // eventDateObj = startDateObj;

    /* -------------------- Members -------------------- */
    const validatedMembers = Array.isArray(members) ? members : [];

    /* -------------------- Create Event -------------------- */
    const event = await Event.create({
      title,
      note,
      category,
      location,
      startDate: startDateObj,
      endDate: endDateObj,
      eventDate: eventDateObj,
      time: {
        from: time.from,
        to: time.to,
      },
      members: validatedMembers,
      createdBy,
    });

    await event.populate([
      { path: "members", select: "name email avatar" },
      { path: "createdBy", select: "name email avatar" },
    ]);

    return sendSuccess(res, 201, "Event created successfully", { event });
  } catch (error) {
    console.error("Create Event Error:", error);
    return sendError(res, 500, "Failed to create event", {
      error: error.message,
    });
  }
};

/**
 * GET ALL EVENTS (Previous, Today, Upcoming)
 * GET /api/events
 */
// export const getAllEvents = async (req, res) => {
//   try {
//     const userId = req.userId;

//     const now = new Date();
//     const todayStart = new Date(
//       now.getFullYear(),
//       now.getMonth(),
//       now.getDate(),
//     );
//     const todayEnd = new Date(todayStart);
//     todayEnd.setDate(todayEnd.getDate() + 1);

//     // Query for events where user is creator or member
//     const baseQuery = {
//       $or: [{ createdBy: userId }, { members: userId }],
//     };

//     // Previous events (events where endDate is before today)
//     const previousEvents = await Event.find({
//       ...baseQuery,
//       endDate: { $lt: todayStart },
//     })
//       .sort({ endDate: -1 })
//       .select("title location startDate endDate eventDate time members")
//       .populate("members", "name avatar")
//       .lean();

//     // Today's events (events that overlap with today - startDate <= today AND endDate >= today)
//     const todayEvents = await Event.find({
//       ...baseQuery,
//       startDate: { $lte: todayEnd },
//       endDate: { $gte: todayStart },
//     })
//       .sort({ "time.from": 1 })
//       .select("title location startDate endDate eventDate time members")
//       .populate("members", "name avatar")
//       .lean();

//     // Upcoming events (events where startDate is after today)
//     const upcomingEvents = await Event.find({
//       ...baseQuery,
//       startDate: { $gte: todayEnd },
//     })
//       .sort({ startDate: 1 })
//       .select("title location startDate endDate eventDate time members")
//       .populate("members", "name avatar")
//       .lean();

//     // Format events to show only first 3 members
//     const formatEvents = (events) => {
//       return events.map((event) => ({
//         _id: event._id,
//         title: event.title,
//         location: event.location,
//         startDate: event.startDate,
//         endDate: event.endDate,
//         eventDate: event.eventDate, // Keep for backward compatibility
//         time: event.time,
//         members: event.members.slice(0, 3),
//         totalMembers: event.members.length,
//       }));
//     };

//     return sendSuccess(res, 200, "Events retrieved successfully", {
//       previous: formatEvents(previousEvents),
//       today: formatEvents(todayEvents),
//       upcoming: formatEvents(upcomingEvents),
//     });
//   } catch (error) {
//     console.error("Get All Events Error:", error);
//     return sendError(res, 500, "Failed to retrieve events", {
//       error: error.message,
//     });
//   }
// };

export const getAllEvents = async (req, res) => {
  try {
    const userId = req.userId;

    const todayStart = dayjs.utc().startOf("day").toDate();
    const todayEnd = dayjs.utc().endOf("day").toDate();

    const baseQuery = {
      $or: [{ createdBy: userId }, { members: userId }],
      isDeleted: false,
    };

    const commonPopulate = [
      { path: "members", select: "name avatar" },
      { path: "createdBy", select: "name avatar" }, // ✅
    ];

    const commonSelect =
      "title location startDate endDate eventDate time members createdBy";

    /* -------- Previous -------- */
    const previousEvents = await Event.find({
      ...baseQuery,
      endDate: { $lt: todayStart },
    })
      .sort({ endDate: -1 })
      .populate(commonPopulate)
      .select(commonSelect)
      .lean();

    /* -------- Today -------- */
    const todayEvents = await Event.find({
      ...baseQuery,
      startDate: { $lte: todayEnd },
      endDate: { $gte: todayStart },
    })
      .sort({ "time.from": 1 })
      .populate(commonPopulate)
      .select(commonSelect)
      .lean();

    /* -------- Upcoming -------- */
    const upcomingEvents = await Event.find({
      ...baseQuery,
      startDate: { $gt: todayEnd },
    })
      .sort({ startDate: 1 })
      .populate(commonPopulate)
      .select(commonSelect)
      .lean();

    const formatEvents = (events) =>
      events.map((event) => ({
        _id: event._id,
        title: event.title,
        location: event.location,
        startDate: event.startDate,
        endDate: event.endDate,
        eventDate: event.eventDate,
        time: event.time,
        members: event.members.slice(0, 3),
        totalMembers: event.members.length,
        createdBy: event.createdBy, // ✅ now included
      }));

    return sendSuccess(res, 200, "Events retrieved successfully", {
      previous: formatEvents(previousEvents),
      today: formatEvents(todayEvents),
      upcoming: formatEvents(upcomingEvents),
    });
  } catch (error) {
    console.error("Get All Events Error:", error);
    return sendError(res, 500, "Failed to retrieve events", {
      error: error.message,
    });
  }
};

/**
 * GET EVENT DETAILS
 * GET /api/events/:id
 */
// export const getEventDetails = async (req, res) => {
//   try {
//     const { eventId } = req.params;

//     const userId = mongoose.Types.ObjectId.isValid(req.userId)
//       ? new mongoose.Types.ObjectId(req.userId)
//       : req.userId;

//     if (!mongoose.Types.ObjectId.isValid(eventId)) {
//       return sendError(res, 400, "Invalid event ID");
//     }

//     const event = await Event.findById(eventId)
//       .populate("members", "name email avatar")
//       .populate("createdBy", "name email avatar");

//     if (!event) {
//       return sendError(res, 404, "Event not found");
//     }

//     const isCreator = event.createdBy._id.equals(userId);
//     const isMember = event.members.some((member) => member._id.equals(userId));

//     if (!isCreator && !isMember) {
//       return sendError(res, 403, "You don't have access to this event");
//     }

//     return sendSuccess(res, 200, "Event details retrieved successfully", {
//       event,
//     });
//   } catch (error) {
//     console.error("Get Event Details Error:", error);
//     return sendError(res, 500, "Failed to retrieve event details", {
//       error: error.message,
//     });
//   }
// };

export const getEventDetails = async (req, res) => {
  // console.log("REQQ PARAMS :", req?.params);
  try {
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return sendError(res, 400, "Invalid event ID");
    }

    const userId = new mongoose.Types.ObjectId(req.userId);

    const event = await Event.findById(eventId)
      .populate("members", "name email avatar")
      .populate("createdBy", "name email avatar");

    if (!event || event.isDeleted) {
      return sendError(res, 404, "Event not found");
    }

    const isCreator = event.createdBy._id.equals(userId);
    const isMember = event.members.some((m) => m._id.equals(userId));

    if (!isCreator && !isMember) {
      return sendError(res, 403, "You don't have access to this event");
    }

    return sendSuccess(res, 200, "Event details retrieved successfully", {
      event: {
        ...event.toObject(),
        startDate: event.startDate, // UTC ISO
        endDate: event.endDate, // UTC ISO
      },
    });
  } catch (error) {
    console.error("Get Event Details Error:", error);
    return sendError(res, 500, "Failed to retrieve event details", {
      error: error.message,
    });
  }
};

/**
 * UPDATE EVENT (including add/remove members)
 * PUT /api/events/:id
 */
export const updateEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.userId;
    const {
      title,
      note,
      category,
      location,
      startDate,
      endDate,
      eventDate,
      time,
      members,
      removeMember,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return sendError(res, 400, "Invalid event ID");
    }

    const event = await Event.findById(eventId);

    if (!event || event.isDeleted) {
      return sendError(res, 404, "Event not found");
    }

    // Only creator can update event
    if (event.createdBy.toString() !== userId) {
      return sendError(res, 403, "Only event creator can update the event");
    }

    // Handle member removal
    if (removeMember) {
      if (!mongoose.Types.ObjectId.isValid(removeMember)) {
        return sendError(res, 400, "Invalid member ID to remove");
      }

      event.members = event.members.filter(
        (member) => member.toString() !== removeMember,
      );
    }

    // Handle member addition
    if (members && Array.isArray(members)) {
      try {
        const validatedMembers = await validateMembers(members);
        // Merge existing and new members (avoid duplicates)
        const existingMemberIds = event.members.map((m) => m.toString());
        const newMembers = validatedMembers.filter(
          (m) => !existingMemberIds.includes(m.toString()),
        );
        event.members = [...event.members, ...newMembers];
      } catch (error) {
        return sendError(res, 400, error.message);
      }
    }

    // Update other fields
    if (title) event.title = title;
    if (note !== undefined) event.note = note;
    if (category) event.category = category;
    if (location) event.location = location;

    // Handle date range updates (new format: startDate/endDate)
    if (startDate !== undefined || endDate !== undefined) {
      // Get current values for validation if only one is provided
      const newStartDate =
        startDate !== undefined ? startDate : event.startDate;
      const newEndDate = endDate !== undefined ? endDate : event.endDate;

      const dateValidation = validateDateRange(newStartDate, newEndDate);
      if (!dateValidation.valid) {
        return sendError(res, 400, dateValidation.error);
      }

      event.startDate = dateValidation.start;
      event.endDate = dateValidation.end;
      event.eventDate = dateValidation.start; // Keep eventDate in sync for backward compatibility
    }

    // Handle legacy eventDate update (backward compatibility)
    if (
      eventDate !== undefined &&
      startDate === undefined &&
      endDate === undefined
    ) {
      // Use noon UTC to prevent timezone rollover
      const eventDateStr = String(eventDate).includes("T")
        ? eventDate
        : `${eventDate}T12:00:00Z`;
      const eventDateObj = new Date(eventDateStr);
      if (isNaN(eventDateObj.getTime())) {
        return sendError(res, 400, "Invalid event date");
      }
      event.eventDate = eventDateObj;
      event.startDate = eventDateObj;
      event.endDate = eventDateObj;
    }

    if (time) {
      if (time.from) {
        if (!isValidTime(time.from)) {
          return sendError(res, 400, "Invalid time.from format. Use HH:MM");
        }
        event.time.from = time.from;
      }
      if (time.to) {
        if (!isValidTime(time.to)) {
          return sendError(res, 400, "Invalid time.to format. Use HH:MM");
        }
        event.time.to = time.to;
      }
    }

    await event.save();

    // Populate and return updated event
    await event.populate([
      { path: "members", select: "name email avatar" },
      { path: "createdBy", select: "name email avatar" },
    ]);

    return sendSuccess(res, 200, "Event updated successfully", { event });
  } catch (error) {
    console.error("Update Event Error:", error);

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return sendError(res, 400, "Validation failed", { errors: messages });
    }

    return sendError(res, 500, "Failed to update event", {
      error: error.message,
    });
  }
};

/**
 * DELETE EVENT
 * DELETE /api/events/:id
 */
export const deleteEvent = async (req, res) => {
  try {
    console.log("REQQ PARAMSS ::", req?.params, "REQ USERID ::", req?.userId);
    const { eventId } = req.params;
    const userId = req.userId;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return sendError(res, 400, "Invalid event ID");
    }

    const event = await Event.findById(eventId);

    if (!event || event?.isDeleted) {
      return sendError(res, 404, "Event not found");
    }

    // Only creator can delete event
    if (!event.createdBy.equals(userId)) {
      return sendError(res, 403, "Only event creator can delete the event");
    }

    // Soft delete: mark as deleted instead of removing
    event.isDeleted = true;
    await event.save();

    return sendSuccess(res, 200, "Event deleted successfully");
  } catch (error) {
    console.error("Delete Event Error:", error);
    return sendError(res, 500, "Failed to delete event", {
      error: error.message,
    });
  }
};

export default {
  createEvent,
  getAllEvents,
  getEventDetails,
  updateEvent,
  deleteEvent,
};
