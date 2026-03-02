import { Vimeo } from "@vimeo/vimeo";
import config from "../config/config.js";

export const vimeoClient = new Vimeo(
  config?.vimeo?.VIMEO_CLIENT_ID,
  config?.vimeo?.VIMEO_CLIENT_SECRET,
  config?.vimeo?.VIMEO_ACCESS_TOKEN
);
