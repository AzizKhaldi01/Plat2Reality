"use client"
import React from 'react';
import { useAppStore } from '@/lib/store';
import { toast } from 'react-hot-toast';
import { DesignManager } from '@/lib/DesignManager';
import { useState } from 'react';
import { furnitureManager, ManualFurnitureItem } from '@/lib/furniture-manager';
import { WayfairFurnitureSelector } from './WayfairFurnitureSelector';


interface ControlPanelProps {
    onResetCamera?: () => void;
    onTopView?: () => void;
    onIsometricView?: () => void;
    onWalkMode?: () => void;
    onExportGLB?: () => Promise<void>;
}

export default function ControlPanel({ onResetCamera, onTopView, onIsometricView, onWalkMode, onExportGLB }: ControlPanelProps) {
    const {
        settings,
        updateSettings,
        modelData,
        addManualFurnitureItem,
        setManualFurniture,
        selectedFurnitureId,
        removeManualFurnitureItem,
        setSelectedFurnitureId,
        transformMode,
        setTransformMode
    } = useAppStore();
    const [prompt, setPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [showWayfairSelector, setShowWayfairSelector] = useState(false);

    const handleGenerateDesign = async () => {
        if (!prompt.trim()) {
            toast.error('Please enter a design prompt');
            return;
        }

        setIsGenerating(true);
        try {
            const config = await DesignManager.processDesignPrompt(prompt);
            updateSettings({ designConfig: config });
            toast.success(`Applied style: ${config.style}`);
        } catch (error) {
            toast.error('Failed to generate design');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const target = e.target;
        const { name, value, type } = target;
        const checked = 'checked' in target ? target.checked : false;
        const parsedValue = type === 'checkbox' ? checked : Number(value);
        updateSettings({ [name]: parsedValue } as any);
    };

    const handleExport = async (format: 'glb' | 'obj' | 'screenshot') => {
        if (!modelData) {
            toast.error('No model to export. Please generate a 3D model first.');
            return;
        }

        if (format === 'glb') {
            try {
                if (onExportGLB) {
                    await onExportGLB();
                    toast.success('GLB file downloaded successfully!');
                } else {
                    toast.error('Export function not available');
                }
            } catch (error) {
                console.error('Export failed:', error);
                toast.error('Failed to export GLB file');
            }
            return;
        }

        if (format === 'screenshot') {
            toast('Screenshot feature coming soon!', { icon: 'ℹ️' });
            return;
        }

        toast(`Export as ${format.toUpperCase()} coming soon!`, { icon: 'ℹ️' });
    };

    const handleAddFurniture = (type: ManualFurnitureItem['type']) => {
        const item = furnitureManager.addFurniture(type);
        addManualFurnitureItem(item);
        toast.success(`Added ${type}`);
    };

    const handleClearFurniture = () => {
        furnitureManager.clear();
        setManualFurniture([]);
        toast.success('Cleared all furniture');
    };

    const handleDeleteSelected = () => {
        if (selectedFurnitureId) {
            furnitureManager.removeFurniture(selectedFurnitureId);
            removeManualFurnitureItem(selectedFurnitureId);
            setSelectedFurnitureId(null);
            toast.success('Deleted item');
        }
    };

    const handleSelectWayfairFurniture = (model: any) => {
        // Calculate a position inside the room
        // If we have room data, place in the center of the first room
        let furniturePosition = { x: 0, y: 1, z: 0 }; // Default: 1 unit above floor

        if (modelData?.rooms && modelData.rooms.length > 0) {
            const firstRoom = modelData.rooms[0];
            if (firstRoom.corners && firstRoom.corners.length > 0) {
                // Calculate room center
                const avgX = firstRoom.corners.reduce((sum: number, c: any) => sum + c.x, 0) / firstRoom.corners.length;
                const avgY = firstRoom.corners.reduce((sum: number, c: any) => sum + c.y, 0) / firstRoom.corners.length;
                furniturePosition = { x: avgX, y: 1, z: avgY }; // Place at room center, 1 unit above floor
            }
        }

        // Add the Sketchfab model to the scene
        const newItem: ManualFurnitureItem = {
            id: `sketchfab_${model.uid}_${Date.now()}`,
            type: model.name,
            category: 'custom',
            position: furniturePosition,
            rotation: 0,
            dimensions: {
                width: 2,
                height: 2,
                depth: 2
            },
            color: 0xFF6B6B, // Bright red-orange so it's visible
            // Note: glbUrl removed - Sketchfab requires OAuth for downloads
            // The furniture will appear as a colored cube placeholder
            sketchfabData: model
        };

        addManualFurnitureItem(newItem);
        setShowWayfairSelector(false);
        toast.success(`Added ${model.name} to scene - Use transform controls to move it!`);

        // Auto-select the new furniture so transform controls appear
        setTimeout(() => {
            setSelectedFurnitureId(newItem.id);
            setTransformMode('translate');
        }, 100);
    };

    return (
        <div className="space-y-8">
            {/* Settings Section */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center space-x-2 mb-6">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                        </svg>
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">Model Settings</h2>
                </div>

                <div className="space-y-6">
                    {/* Wall Height Slider */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium text-gray-700">Wall Height</label>
                            <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded">{settings.wallHeight} ft</span>
                        </div>
                        <div className="relative flex items-center">
                            <input
                                type="range"
                                name="wallHeight"
                                min={8}
                                max={12}
                                step={0.1}
                                value={settings.wallHeight}
                                onChange={handleChange}
                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 hover:accent-blue-700 transition-all"
                            />
                        </div>
                        <div className="flex justify-between text-xs text-gray-400 font-medium">
                            <span>8 ft</span>
                            <span>12 ft</span>
                        </div>
                    </div>

                    {/* Wall Thickness Slider */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium text-gray-700">Wall Thickness</label>
                            <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded">{settings.wallThickness} in</span>
                        </div>
                        <div className="relative flex items-center">
                            <input
                                type="range"
                                name="wallThickness"
                                min={4}
                                max={12}
                                step={0.5}
                                value={settings.wallThickness}
                                onChange={handleChange}
                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 hover:accent-blue-700 transition-all"
                            />
                        </div>
                        <div className="flex justify-between text-xs text-gray-400 font-medium">
                            <span>4 in</span>
                            <span>12 in</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Show Ceiling Toggle */}
                        <label className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-blue-200 hover:bg-blue-50/50 cursor-pointer transition-all duration-200 group">
                            <span className="text-sm font-medium text-gray-700 group-hover:text-blue-700">Ceiling</span>
                            <div className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="showCeiling"
                                    checked={settings.showCeiling}
                                    onChange={handleChange}
                                    className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                            </div>
                        </label>

                        {/* Show Measurements Toggle */}
                        <label className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-blue-200 hover:bg-blue-50/50 cursor-pointer transition-all duration-200 group">
                            <span className="text-sm font-medium text-gray-700 group-hover:text-blue-700">Dimensions</span>
                            <div className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="showMeasurements"
                                    checked={settings.showMeasurements}
                                    onChange={handleChange}
                                    className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                            </div>
                        </label>
                    </div>

                    {/* Material Preset */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Style Preset</label>
                        <div className="relative">
                            <select
                                name="materialPreset"
                                value={settings.materialPreset}
                                onChange={handleChange}
                                className="block w-full rounded-lg border-gray-300 bg-gray-50 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm py-2.5 px-3 appearance-none cursor-pointer hover:bg-white transition-colors"
                            >
                                <option value="default">Standard White</option>
                                <option value="modern">Modern Concrete</option>
                                <option value="classic">Classic Warm</option>
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Furniture Toggle */}
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                            <span className="text-xl">🛋️</span>
                            <span className="text-sm font-medium text-gray-700">Show Furniture</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                name="showFurniture"
                                checked={settings.showFurniture}
                                onChange={handleChange}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                    </div>

                    {/* Manual Furniture Section */}
                    <div className="space-y-3 pt-4 border-t">
                        <h3 className="text-sm font-bold text-gray-900">Add Furniture</h3>
                        <div className="grid grid-cols-3 gap-2">
                            <button
                                onClick={() => handleAddFurniture('cube')}
                                className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-xs flex flex-col items-center gap-1 transition-colors"
                            >
                                <span className="text-lg">📦</span>
                                <span>Cube</span>
                            </button>
                            <button
                                onClick={() => handleAddFurniture('chair')}
                                className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-xs flex flex-col items-center gap-1 transition-colors"
                            >
                                <span className="text-lg">🪑</span>
                                <span>Chair</span>
                            </button>
                            <button
                                onClick={() => handleAddFurniture('table')}
                                className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-xs flex flex-col items-center gap-1 transition-colors"
                            >
                                <span className="text-lg">🪵</span>
                                <span>Table</span>
                            </button>
                            <button
                                onClick={() => handleAddFurniture('bed')}
                                className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-xs flex flex-col items-center gap-1 transition-colors"
                            >
                                <span className="text-lg">🛏️</span>
                                <span>Bed</span>
                            </button>
                            <button
                                onClick={() => handleAddFurniture('sofa')}
                                className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-xs flex flex-col items-center gap-1 transition-colors"
                            >
                                <span className="text-lg">🛋️</span>
                                <span>Sofa</span>
                            </button>
                        </div>

                        {/* Wayfair 3D Furniture Button */}
                        <button
                            onClick={() => setShowWayfairSelector(true)}
                            className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                            Browse Wayfair 3D Furniture
                        </button>

                        <button
                            onClick={handleClearFurniture}
                            className="w-full py-2 text-xs text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            Clear All Furniture
                        </button>
                    </div>

                    {/* Selected Item Controls */}
                    {selectedFurnitureId && (
                        <div className="pt-4 border-t animate-in fade-in slide-in-from-top-2">
                            <h3 className="text-sm font-bold text-gray-900 mb-2">Selected Item</h3>

                            <div className="flex gap-2 mb-3">
                                <button
                                    onClick={() => setTransformMode('translate')}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${transformMode === 'translate'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                        }`}
                                >
                                    Move ↔️
                                </button>
                                <button
                                    onClick={() => setTransformMode('rotate')}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${transformMode === 'rotate'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                        }`}
                                >
                                    Rotate 🔄
                                </button>
                            </div>

                            <button
                                onClick={handleDeleteSelected}
                                className="w-full flex items-center justify-center space-x-2 bg-red-50 hover:bg-red-100 text-red-600 py-2 px-4 rounded-lg transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span className="text-sm font-medium">Delete Item</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* AI Design Studio */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center space-x-2 mb-6">
                    <div className="bg-purple-100 p-2 rounded-lg text-purple-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">AI Design Studio</h2>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Design Prompt</label>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="e.g., Modern Scandinavian living room with warm oak tones..."
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 text-sm p-3 min-h-[80px]"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={handleGenerateDesign}
                            disabled={isGenerating || !modelData}
                            className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            {isGenerating ? (
                                <>
                                    <span className="animate-spin">✨</span> Generating...
                                </>
                            ) : (
                                <>
                                    <span>✨</span> Generate Style
                                </>
                            )}
                        </button>
                    </div>

                    {settings.designConfig && (
                        <div className="bg-purple-50 rounded-lg p-3 text-xs text-purple-800">
                            <p className="font-semibold mb-1">Active Style: {settings.designConfig.style}</p>
                            <div className="flex gap-1 mt-2">
                                {settings.designConfig.palette.map((color: string, i: number) => (
                                    <div key={i} className="w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: color }} title={color} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Debug AI JSON */}
                    {modelData?.ai_config && (
                        <button
                            onClick={() => {
                                const jsonString = JSON.stringify(modelData.ai_config, null, 2);
                                const blob = new Blob([jsonString], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = 'ai_config.json';
                                a.click();
                                URL.revokeObjectURL(url);
                                toast.success('Downloaded AI JSON');
                            }}
                            className="w-full text-xs text-gray-500 hover:text-purple-600 underline text-center"
                        >
                            Download Raw AI JSON
                        </button>
                    )}
                </div>
            </div>

            {/* View Controls */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center space-x-2 mb-4">
                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Camera</h3>
                </div>
                <div className="grid grid-cols-4 gap-2">
                    <button
                        onClick={onResetCamera}
                        className="flex flex-col items-center justify-center p-3 rounded-lg bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-600 transition-all duration-200 border border-transparent hover:border-blue-100 group"
                    >
                        <span className="text-xl mb-1 group-hover:scale-110 transition-transform">🔄</span>
                        <span className="text-xs font-medium">Reset</span>
                    </button>
                    <button
                        onClick={onTopView}
                        className="flex flex-col items-center justify-center p-3 rounded-lg bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-600 transition-all duration-200 border border-transparent hover:border-blue-100 group"
                    >
                        <span className="text-xl mb-1 group-hover:scale-110 transition-transform">⬇️</span>
                        <span className="text-xs font-medium">Top</span>
                    </button>
                    <button
                        onClick={onIsometricView}
                        className="flex flex-col items-center justify-center p-3 rounded-lg bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-600 transition-all duration-200 border border-transparent hover:border-blue-100 group"
                    >
                        <span className="text-xl mb-1 group-hover:scale-110 transition-transform">📐</span>
                        <span className="text-xs font-medium">Iso</span>
                    </button>
                    <button
                        onClick={onWalkMode}
                        className="flex flex-col items-center justify-center p-3 rounded-lg bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-600 transition-all duration-200 border border-transparent hover:border-blue-100 group"
                    >
                        <span className="text-xl mb-1 group-hover:scale-110 transition-transform">🚶</span>
                        <span className="text-xs font-medium">Walk</span>
                    </button>
                </div>
            </div>

            {/* Export Section */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center space-x-2 mb-4">
                    <div className="bg-green-100 p-2 rounded-lg text-green-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Export</h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                    <button
                        onClick={() => handleExport('glb')}
                        disabled={!modelData}
                        className="flex items-center justify-center space-x-2 w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-sm hover:shadow"
                    >
                        <span>Export GLB Model</span>
                    </button>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={() => handleExport('obj')}
                            disabled={!modelData}
                            className="w-full bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 disabled:bg-gray-50 disabled:text-gray-300 disabled:cursor-not-allowed text-gray-700 font-medium py-2 px-4 rounded-lg transition-all duration-200"
                        >
                            OBJ
                        </button>
                        <button
                            onClick={() => handleExport('screenshot')}
                            disabled={!modelData}
                            className="w-full bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 disabled:bg-gray-50 disabled:text-gray-300 disabled:cursor-not-allowed text-gray-700 font-medium py-2 px-4 rounded-lg transition-all duration-200"
                        >
                            Screenshot
                        </button>
                    </div>
                </div>
            </div>

            {modelData && (
                <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-6 text-white shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold">Model Stats</h3>
                        <span className="bg-white/20 px-2 py-1 rounded text-xs font-medium">Ready</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                            <p className="text-xs text-gray-400 uppercase tracking-wider">Walls</p>
                            <p className="text-xl font-bold">{modelData.walls?.length || 0}</p>
                        </div>
                        <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                            <p className="text-xs text-gray-400 uppercase tracking-wider">Rooms</p>
                            <p className="text-xl font-bold">{modelData.rooms?.length || 0}</p>
                        </div>
                        <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                            <p className="text-xs text-gray-400 uppercase tracking-wider">Doors</p>
                            <p className="text-xl font-bold">{modelData.doors?.length || 0}</p>
                        </div>
                        <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                            <p className="text-xs text-gray-400 uppercase tracking-wider">Windows</p>
                            <p className="text-xl font-bold">{modelData.windows?.length || 0}</p>
                        </div>
                    </div>
                    {modelData.metadata?.totalArea && (
                        <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
                            <span className="text-sm text-gray-300">Total Area</span>
                            <span className="text-lg font-bold">{Math.round(modelData.metadata.totalArea)} sq ft</span>
                        </div>
                    )}
                </div>
            )}

            {/* Wayfair Furniture Selector Modal */}
            {showWayfairSelector && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[80vh] flex flex-col">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200">
                            <h2 className="text-2xl font-bold text-gray-900">Wayfair 3D Furniture Catalog</h2>
                            <button
                                onClick={() => setShowWayfairSelector(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Wayfair Selector Component */}
                        <div className="flex-1 overflow-hidden">
                            <WayfairFurnitureSelector onSelectFurniture={handleSelectWayfairFurniture} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
