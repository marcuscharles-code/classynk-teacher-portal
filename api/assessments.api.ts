import axiosClient from "../api/axiosInstance";



export const getMe = async () => {
  try {
    const response = await axiosClient.get(`/cbt/assessments`);
    return response.data.data;
  } catch (error) {
    console.error("Get me error:", error);
    throw error;
  }
};

