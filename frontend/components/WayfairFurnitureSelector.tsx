"use client"
import React, { useState, useEffect } from 'react';
import { sketchfabAPI, SketchfabModel } from '@/lib/sketchfab-api';

interface FurnitureSelectorProps {
    onSelectFurniture: (model: SketchfabModel) => void;
    category?: string;
}

export function WayfairFurnitureSelector({ onSelectFurniture, category }: FurnitureSelectorProps) {
    const [models, setModels] = useState<SketchfabModel[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Load models on mount
    useEffect(() => {
        loadModels();
    }, [category]);

    const loadModels = async () => {
        setLoading(true);
        setError(null);
        try {
            let fetchedModels: SketchfabModel[];

            if (category) {
                fetchedModels = await sketchfabAPI.searchByCategory(category);
            } else {
                fetchedModels = await sketchfabAPI.searchFurniture('furniture');
            }

            console.log('Sketchfab API Response:', fetchedModels);
            console.log('Number of models:', fetchedModels.length);

            setModels(fetchedModels);
        } catch (err) {
            console.error('Sketchfab API Error Details:', err);
            setError(err instanceof Error ? err.message : 'Failed to load furniture');
        } finally {
            setLoading(false);
        }
    };

    const filteredModels = models.filter(model =>
        model.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        model.user.displayName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="w-full h-full flex flex-col bg-white rounded-lg shadow-lg">
            {/* Header */}
            <div className="p-4 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Sketchfab 3D Furniture</h2>
                <p className="text-sm text-gray-600">
                    800,000+ free 3D models • No authentication required
                </p>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-gray-200">
                <input
                    type="text"
                    placeholder="Search furniture..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
            </div>

            {/* Models Grid */}
            <div className="flex-1 overflow-y-auto p-4">
                {loading && (
                    <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                )}

                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                        <p className="text-red-800 font-medium">Error</p>
                        <p className="text-red-600 text-sm mt-1">{error}</p>
                        <button
                            onClick={loadModels}
                            className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {!loading && !error && filteredModels.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                        <p className="text-lg font-medium">No furniture found</p>
                        <p className="text-sm mt-1">Try a different search term</p>
                    </div>
                )}

                {!loading && !error && filteredModels.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {filteredModels.map((model, idx) => (
                            <div
                                key={model.uid || idx}
                                onClick={() => onSelectFurniture(model)}
                                className="group cursor-pointer bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-xl transition-all duration-200 hover:scale-105"
                            >
                                {/* Model Thumbnail */}
                                <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200">
                                    {model.thumbnails?.images?.[0]?.url ? (
                                        <img
                                            src={model.thumbnails.images[0].url}
                                            alt={model.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <svg
                                                className="w-16 h-16 text-gray-400 group-hover:text-blue-500 transition-colors"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                                />
                                            </svg>
                                        </div>
                                    )}
                                </div>

                                {/* Model Info */}
                                <div className="p-3">
                                    <h3 className="font-semibold text-sm text-gray-800 line-clamp-2 mb-1">
                                        {model.name}
                                    </h3>
                                    <p className="text-xs text-gray-500 mb-2">
                                        by {model.user.displayName}
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-600">
                                            ❤️ {model.likeCount}
                                        </span>
                                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                            Free
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">
                        {filteredModels.length} {filteredModels.length === 1 ? 'model' : 'models'} found
                    </span>
                    <button
                        onClick={loadModels}
                        disabled={loading}
                        className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded-md transition-colors disabled:opacity-50"
                    >
                        Refresh
                    </button>
                </div>
            </div>
        </div>
    );
}
