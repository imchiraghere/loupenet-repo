export const getCursorPaginationQuery = (page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  return { skip, limit };
};

export const formatPaginationResponse = (items, page, limit, total) => {
  const totalPages = Math.ceil(total / limit);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext,
      hasPrev,
    },
  };
};

export const getCursorPaginationQuery2 = (cursor = null, limit = 20) => {
  const query = cursor ? { _id: { $lt: cursor } } : {};
  return { query, limit: limit + 1 };
};

export const formatCursorPaginationResponse = (items, limit) => {
  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, -1) : items;
  const nextCursor = hasMore ? data[data.length - 1]?._id : null;

  return {
    items: data,
    hasMore,
    nextCursor,
  };
};

export default {
  getCursorPaginationQuery,
  formatPaginationResponse,
  getCursorPaginationQuery2,
  formatCursorPaginationResponse,
};
