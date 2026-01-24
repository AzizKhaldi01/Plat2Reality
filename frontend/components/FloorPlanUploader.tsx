"use client"
import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAppStore } from '@/lib/store';
import FloorPlanDataViewer from './FloorPlanDataViewer';

export default function FloorPlanUploader() {
    const [preview, setPreview] = useState<string>('');
    const [uploading, setUploading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [extractedData, setExtractedData] = useState<any>(null);
    const [mode, setMode] = useState<'upload' | 'json'>('upload');
    const [jsonInput, setJsonInput] = useState('');
    const [imageDimensions, setImageDimensions] = useState<{ width: number, height: number } | null>(null);

    const { uploadedFileId, setUploadedFileId, setModelData, settings } = useAppStore();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const droppedFile = acceptedFiles[0];
        if (!droppedFile) return;

        setFile(droppedFile);

        // Show preview
        const url = URL.createObjectURL(droppedFile);
        setPreview(url);

        // Get image dimensions
        const img = new Image();
        img.onload = () => {
            setImageDimensions({ width: img.width, height: img.height });
        };
        img.src = url;

        // Upload to backend (optional, keeping for compatibility)
        const formData = new FormData();
        formData.append('file', droppedFile);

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
            toast.error('Backend upload failed, but you can still try to generate 3D model.');
            setUploadedFileId('local-file');
        } finally {
            setUploading(false);
        }
    }, [setUploadedFileId]);

    const handleProcess = async () => {
        if (!file) {
            toast.error('Please upload a floor plan first');
            return;
        }

        if (!uploadedFileId || uploadedFileId === 'local-file') {
            toast.error('File not uploaded to backend. Please try uploading again.');
            return;
        }

        try {
            setProcessing(true);
            toast.loading('Analyzing floor plan with Computer Vision...', { id: 'processing' });

            // Call Python backend directly
            const resp = await axios.post('http://localhost:8000/api/process', {
                file_id: uploadedFileId,
                prompt: prompt,
                settings: {
                    wall_height: settings.wallHeight,
                    wall_thickness: settings.wallThickness,
                    scale_factor: 1.0 // You might want to calculate this from imageDimensions
                }
            });

            const rawData = resp.data;
            console.log('CV Raw Data:', rawData);

            // The Python backend returns coordinates as objects {x, y}, so we don't need to map from arrays
            // But we ensure the structure matches what the app expects
            const processedData = {
                ...rawData,
                walls: rawData.walls || [],
                doors: rawData.doors || [],
                windows: rawData.windows || [],
                rooms: rawData.rooms?.map((r: any) => ({
                    ...r,
                    bounds: r.bounds || r.polygon?.map((p: any) => ({ x: p[0], y: p[1] })) || []
                })) || []
            };

            toast.success('3D model generated!', { id: 'processing' });
            setModelData(processedData);
            setExtractedData(rawData);
            console.log('Processed Model Data:', processedData);
        } catch (err) {
            console.error(err);
            toast.error('Processing failed. Please ensure the backend is running.', { id: 'processing' });
        } finally {
            setProcessing(false);
        }
    };

    const handleJsonSubmit = () => {
        try {
            setProcessing(true);
            toast.loading('Processing JSON data...', { id: 'processing' });

            // Clean the JSON input (remove markdown code blocks if present)
            let cleanedJson = jsonInput.trim();
            cleanedJson = cleanedJson.replace(/```json\n?|\n?```/g, '').trim();

            const rawData = JSON.parse(cleanedJson);
            console.log('Parsed JSON Data:', rawData);

            // Transform data to match internal structure (arrays to objects)
            const processedData = {
                ...rawData,
                walls: rawData.walls?.map((w: any) => ({
                    ...w,
                    start: { x: w.start[0], y: w.start[1] },
                    end: { x: w.end[0], y: w.end[1] }
                })) || [],
                doors: rawData.doors?.map((d: any) => ({
                    ...d,
                    position: { x: d.position[0], y: d.position[1] }
                })) || [],
                windows: rawData.windows?.map((w: any) => ({
                    ...w,
                    position: { x: w.position[0], y: w.position[1] }
                })) || [],
                rooms: rawData.rooms?.map((r: any) => ({
                    ...r,
                    bounds: r.polygon?.map((p: any) => ({ x: p[0], y: p[1] })) || []
                })) || []
            };

            toast.success('3D model generated from JSON!', { id: 'processing' });
            setModelData(processedData);
            setExtractedData(rawData);
            setUploadedFileId('json-input');
            console.log('Processed Model Data:', processedData);
        } catch (err) {
            console.error(err);
            toast.error('Invalid JSON format. Please check your input.', { id: 'processing' });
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
            {/* Mode Toggle */}
            <div className="flex gap-2 p-1 bg-gray-100 rounded-lg">
                <button
                    onClick={() => setMode('upload')}
                    className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${mode === 'upload'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                        }`}
                >
                    📤 Upload Image
                </button>
                <button
                    onClick={() => setMode('json')}
                    className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${mode === 'json'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                        }`}
                >
                    📝 Paste JSON
                </button>
            </div>

            {mode === 'upload' ? (
                <>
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

                    {uploadedFileId && !processing && (
                        <div className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
                            <label className="block text-sm font-medium text-gray-700">
                                AI Customization Prompt (Optional)
                            </label>
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="e.g., 'Focus on accurate measurements and room labels'"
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
                                <span>Generate 3D Model with AI</span>
                            </span>
                        </button>
                    )}
                </>
            ) : (
                <>
                    {/* JSON Input Mode */}
                    <div className="space-y-3">
                        <label className="block text-sm font-medium text-gray-700">
                            Paste Floor Plan JSON Data
                        </label>
                        <textarea
                            value={jsonInput}
                            onChange={(e) => setJsonInput(e.target.value)}
                            placeholder='Paste your JSON here (with or without ```json markers)...'
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 resize-none font-mono text-sm"
                            rows={15}
                        />
                        <p className="text-xs text-gray-500">
                            💡 Tip: You can paste JSON with or without markdown code blocks (```json)
                        </p>
                    </div>

                    {jsonInput && !processing && (
                        <button
                            onClick={handleJsonSubmit}
                            className="w-full group relative overflow-hidden bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:shadow-green-500/30 transition-all duration-300 transform hover:-translate-y-0.5"
                        >
                            <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-500 ease-out -skew-x-12 -translate-x-full"></div>
                            <span className="relative flex items-center justify-center space-x-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span>Generate 3D Model from JSON</span>
                            </span>
                        </button>
                    )}
                </>
            )}

            {processing && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100 text-center space-y-3">
                    <div className="relative mx-auto w-12 h-12">
                        <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">Processing Floor Plan</p>
                        <p className="text-sm text-gray-500">
                            {mode === 'upload' ? 'Analyzing with AI...' : 'Parsing JSON data...'}
                        </p>
                    </div>
                </div>
            )}

            {/* Display extracted data */}
            <FloorPlanDataViewer data={extractedData} />
        </div>
    );
}
