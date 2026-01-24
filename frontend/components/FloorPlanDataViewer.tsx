"use client"
import React from 'react';

interface FloorPlanDataViewerProps {
    data: any;
}

export default function FloorPlanDataViewer({ data }: FloorPlanDataViewerProps) {
    if (!data) return null;

    return (
        <div className="mt-6 space-y-4">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    Extracted Floor Plan Data
                </h3>

                {/* Metadata */}
                {data.metadata && (
                    <div className="mb-4 p-4 bg-white rounded-lg shadow-sm">
                        <h4 className="font-semibold text-sm text-gray-700 mb-2">📐 Metadata</h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <span className="text-gray-500">Image Size:</span>
                                <span className="ml-2 font-medium">{data.metadata.imageWidth} × {data.metadata.imageHeight}px</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Scale:</span>
                                <span className="ml-2 font-medium">{data.metadata.scaleInfo || 'Auto-detected'}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Statistics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <StatCard
                        icon="🧱"
                        label="Walls"
                        count={data.walls?.length || 0}
                        color="blue"
                    />
                    <StatCard
                        icon="🚪"
                        label="Doors"
                        count={data.doors?.length || 0}
                        color="green"
                    />
                    <StatCard
                        icon="🪟"
                        label="Windows"
                        count={data.windows?.length || 0}
                        color="cyan"
                    />
                    <StatCard
                        icon="🏠"
                        label="Rooms"
                        count={data.rooms?.length || 0}
                        color="purple"
                    />
                </div>

                {/* Rooms Details */}
                {data.rooms && data.rooms.length > 0 && (
                    <div className="p-4 bg-white rounded-lg shadow-sm">
                        <h4 className="font-semibold text-sm text-gray-700 mb-3">🏠 Detected Rooms</h4>
                        <div className="space-y-2">
                            {data.rooms.map((room: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                                    <div className="flex items-center space-x-2">
                                        <span className="text-xs font-medium text-gray-900 capitalize">
                                            {room.label || `Room ${idx + 1}`}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            ID: {room.id}
                                        </span>
                                    </div>
                                    {room.area && (
                                        <span className="text-xs text-gray-600">
                                            {Math.round(room.area).toLocaleString()} px²
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Stairs */}
                {data.stairs && data.stairs.length > 0 && (
                    <div className="mt-3 p-4 bg-white rounded-lg shadow-sm">
                        <h4 className="font-semibold text-sm text-gray-700 mb-3">🪜 Stairs</h4>
                        <div className="space-y-2">
                            {data.stairs.map((stair: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-xs">
                                    <span className="font-medium">{stair.id}</span>
                                    <div className="flex items-center space-x-3">
                                        <span className="text-gray-600">{stair.stepCount} steps</span>
                                        <span className={`px-2 py-1 rounded ${stair.direction === 'up' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                            {stair.direction === 'up' ? '↑' : '↓'} {stair.direction}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Raw Data Toggle */}
                <details className="mt-4">
                    <summary className="cursor-pointer text-xs text-gray-600 hover:text-gray-900 font-medium">
                        View Raw JSON Data
                    </summary>
                    <pre className="mt-2 p-3 bg-gray-900 text-green-400 rounded-lg text-xs overflow-auto max-h-64">
                        {JSON.stringify(data, null, 2)}
                    </pre>
                </details>
            </div>
        </div>
    );
}

interface StatCardProps {
    icon: string;
    label: string;
    count: number;
    color: 'blue' | 'green' | 'cyan' | 'purple';
}

function StatCard({ icon, label, count, color }: StatCardProps) {
    const colorClasses = {
        blue: 'bg-blue-100 text-blue-700 border-blue-200',
        green: 'bg-green-100 text-green-700 border-green-200',
        cyan: 'bg-cyan-100 text-cyan-700 border-cyan-200',
        purple: 'bg-purple-100 text-purple-700 border-purple-200',
    };

    return (
        <div className={`p-3 rounded-lg border ${colorClasses[color]}`}>
            <div className="text-2xl mb-1">{icon}</div>
            <div className="text-2xl font-bold">{count}</div>
            <div className="text-xs font-medium opacity-80">{label}</div>
        </div>
    );
}
