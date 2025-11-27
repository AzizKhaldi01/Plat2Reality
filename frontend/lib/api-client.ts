import axios from 'axios';

const API_URL = "http://localhost:8000";

export const uploadFloorPlan = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post(`${API_URL}/api/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data; // {file_id, ...}
};

export const processFloorPlan = async (fileId: string, settings?: any) => {
    const payload = { file_id: fileId, settings };
    const response = await axios.post(`${API_URL}/api/process`, payload);
    return response.data; // model data JSON
};

export const exportModel = async (modelData: any, format: string = 'glb') => {
    const payload = { model_data: modelData, format };
    const response = await axios.post(`${API_URL}/api/export`, payload);
    return response.data;
};
