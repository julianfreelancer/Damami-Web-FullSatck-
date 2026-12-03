import axiosInstance from './axiosInstance';

export interface UploadResponse {
  url: string;
  publicId?: string;
}

export const uploadApi = {
  uploadImage: async (file: File, folder = 'damamai/uploads'): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', folder);

    const res = await axiosInstance.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (res.data && res.data.data && res.data.data.url) {
      return res.data.data.url;
    }

    throw new Error('इमेज अपलोड नहीं हो सकी (Upload failed)');
  },
};
