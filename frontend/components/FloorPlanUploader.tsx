"use client"
import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAppStore } from '@/lib/store';

export default function FloorPlanUploader() {
    const [preview, setPreview] = useState<string>('');
    const [uploading, setUploading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [prompt, setPrompt] = useState('');

    const { uploadedFileId, setUploadedFileId, setModelData, settings } = useAppStore();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        // Show preview
        const url = URL.createObjectURL(file);
        setPreview(url);

        // Upload to backend
        const formData = new FormData();
        formData.append('file', file);

        try {
            setUploading(true);
            const resp = await axios.post(`http://localhost:8000/api/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            toast.success('File uploaded successfully!');
            setUploadedFileId(resp.data.file_id);
            console.log('Uploaded file_id:', resp.data.file_id);
        } catch (err) {
            console.error(err);
            toast.error('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    }, [setUploadedFileId]);

    const handleProcess = async () => {
        if (!uploadedFileId) {
            toast.error('Please upload a floor plan first');
            return;
        }

        try {
            setProcessing(true);
            toast.loading('Processing floor plan...', { id: 'processing' });

            const resp = await axios.post(`http://localhost:8000/api/process`, {
                file_id: uploadedFileId,
                settings: {
                    wall_height: settings.wallHeight,
                    wall_thickness: settings.wallThickness / 12, // Convert inches to feet
                    scale_factor: 1.0
                },
                prompt: prompt
            });

            toast.success('3D model generated!', { id: 'processing' });
            setModelData(resp.data);
            console.log('Model data:', resp.data);
        } catch (err) {
            console.error(err);
            toast.error('Processing failed. Please try again.', { id: 'processing' });
        } finally {
            setProcessing(false);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/jpeg': [],
            'image/png': [],
            'application/pdf': [],
        },
        maxFiles: 1,
        maxSize: 10 * 1024 * 1024, // 10MB
    });

    return (
        <div className="mt-6 space-y-6">
            <div className="relative group">
                <div className={`absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 ${isDragActive ? 'opacity-100 blur-md' : 'blur opacity-20'}`}></div>
                <div
                    {...getRootProps()}
                    className={`relative bg-white rounded-xl p-8 text-center cursor-pointer transition-all duration-300 border-2 ${isDragActive
                        ? 'border-transparent bg-blue-50/50 backdrop-blur-sm'
                        : 'border-gray-100 hover:border-blue-100'
                        }`}
                >
                    <input {...getInputProps()} />
                    <div className="space-y-4">
                        <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${isDragActive ? 'bg-blue-100 text-blue-600 scale-110' : 'bg-gray-50 text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-500'}`}>
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                        </div>
                        <div>
                            {isDragActive ? (
                                <p className="text-blue-600 font-semibold text-lg">Drop your floor plan here</p>
                            ) : (
                                <>
                                    <p className="text-gray-900 font-semibold text-lg">Upload Floor Plan</p>
                                    <p className="text-sm text-gray-500 mt-1">Drag & drop or click to browse</p>
                                    <div className="flex items-center justify-center space-x-2 mt-2">
                                        <span className="px-2 py-1 rounded bg-gray-100 text-xs text-gray-500 font-medium">JPG</span>
                                        <span className="px-2 py-1 rounded bg-gray-100 text-xs text-gray-500 font-medium">PNG</span>
                                        <span className="px-2 py-1 rounded bg-gray-100 text-xs text-gray-500 font-medium">PDF</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {preview && (
                <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="flex items-center justify-between">
                        <p className="font-semibold text-sm text-gray-700">Preview</p>
                        <span className="text-xs text-green-600 font-medium flex items-center bg-green-50 px-2 py-1 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></span>
                            Ready to process
                        </span>
                    </div>
                    <div className="relative rounded-xl overflow-hidden bg-gray-900 shadow-lg group">
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-300"></div>
                        <img
                            src={preview}
                            alt="Floor plan preview"
                            className="w-full h-48 object-contain bg-white/5 backdrop-blur-sm"
                        />
                    </div>
                </div>
            )}

            {/* AI Prompt Input */}
            {uploadedFileId && !processing && (
                <div className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
                    <label className="block text-sm font-medium text-gray-700">
                        AI Customization Prompt (Optional)
                    </label>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="e.g., 'Modern minimalist style with blue walls and a leather sofa in the living room'"
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none"
                        rows={3}
                    />
                </div>
            )}

            {uploading && (
                <div className="flex items-center space-x-3 text-blue-600 bg-blue-50 p-4 rounded-xl border border-blue-100 animate-pulse">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                    <p className="text-sm font-medium">Uploading your floor plan...</p>
                </div>
            )}

            {uploadedFileId && !processing && (
                <button
                    onClick={handleProcess}
                    className="w-full group relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:shadow-blue-500/30 transition-all duration-300 transform hover:-translate-y-0.5"
                >
                    <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-500 ease-out -skew-x-12 -translate-x-full"></div>
                    <span className="relative flex items-center justify-center space-x-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                        <span>Generate 3D Model</span>
                    </span>
                </button>
            )}

            {processing && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100 text-center space-y-3">
                    <div className="relative mx-auto w-12 h-12">
                        <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">Processing Floor Plan</p>
                        <p className="text-sm text-gray-500">Detecting walls, doors, and windows...</p>
                    </div>
                </div>
            )}
        </div>
    );
}

