
import axios from 'axios';


const API = axios.create({
  baseURL: 'http://localhost:5000/api', 
});


API.interceptors.request.use(
  (config) => {

    const token = localStorage.getItem('token'); 

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {

      console.error("Session expired. Logging out...");
      localStorage.removeItem('token'); 
      window.location.href = '/login';  
    }
    return Promise.reject(error);
  }
);


export const uploadSyllabus = (formData) => API.post('/planner/upload-syllabus', formData, {
    headers: {
        'Content-Type': 'multipart/form-data',
    },
});

export default API;