"use client"
import { useRef } from 'react';
import FloorPlanUploader from '@/components/FloorPlanUploader';
import Scene3D, { Scene3DHandle } from '@/components/Scene3D';
import ControlPanel from '@/components/ControlPanel';

export default function Home() {
    const scene3DRef = useRef<Scene3DHandle>(null);

    const handleResetCamera = () => {
        scene3DRef.current?.resetCamera();
    };

    const handleTopView = () => {
        scene3DRef.current?.setTopView();
    };

    const handleIsometricView = () => {
        scene3DRef.current?.setIsometricView();
    };

    const handleWalkMode = () => {
        scene3DRef.current?.enableWalkMode();
    };

    const handleExportGLB = async () => {
        if (scene3DRef.current) {
            await scene3DRef.current.exportGLB();
        }
    };

    return (
        <div className="flex h-full">
            {/* Left panel */}
            <aside className="w-80 bg-white border-r p-4 overflow-y-auto shadow-lg">
                <ControlPanel
                    onResetCamera={handleResetCamera}
                    onTopView={handleTopView}
                    onIsometricView={handleIsometricView}
                    onWalkMode={handleWalkMode}
                    onExportGLB={handleExportGLB}
                />
                <FloorPlanUploader />
            </aside>
            {/* 3D viewport */}
            <section className="flex-1 bg-gray-100">
                <Scene3D ref={scene3DRef} />
            </section>
        </div>
    );
}

