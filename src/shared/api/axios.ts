import axios from "axios";
import { apiBaseUrl } from "@/shared/config/env";

export const axiosClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
});
