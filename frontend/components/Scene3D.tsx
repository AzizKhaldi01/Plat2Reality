"use client"
import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Stats, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '@/lib/store';
import { buildSceneFromData } from '@/lib/three-builder';
import { glbExporter } from '@/lib/glb-exporter';
import { ManualFurnitureLayer } from './ManualFurniture';

function SceneContent({ sceneGroupRef }: { sceneGroupRef: React.RefObject<THREE.Group> }) {
    const { modelData, settings } = useAppStore();
    const groupRef = sceneGroupRef;

    useEffect(() => {
        if (modelData && groupRef.current) {
            // Clear previous children
            while (groupRef.current.children.length) {
                groupRef.current.remove(groupRef.current.children[0]);
            }
            const sceneGroup = buildSceneFromData(modelData, settings);
            groupRef.current.add(sceneGroup);
        }
    }, [modelData, settings]);

    return (
        <group ref={groupRef} />
    );
}

function CameraController({ onReady }: { onReady?: (controls: any) => void }) {
    const { camera, gl } = useThree();
    const controlsRef = useRef<any>();

    useEffect(() => {
        if (controlsRef.current && onReady) {
            onReady(controlsRef.current);
        }
    }, [onReady]);

    return <OrbitControls ref={controlsRef} args={[camera, gl.domElement]} enableDamping dampingFactor={0.05} />;
}

function WalkModeController({ onExit, controlsRef }: { onExit: () => void, controlsRef: React.MutableRefObject<{ enabled: boolean }> }) {
    const { camera, gl } = useThree();
    const moveForward = useRef(false);
    const moveBackward = useRef(false);
    const moveLeft = useRef(false);
    const moveRight = useRef(false);
    const isRightMouseDown = useRef(false);
    const isLeftMouseDown = useRef(false);

    // Movement speed
    const speed = 10.0;

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': moveForward.current = true; break;
                case 'ArrowLeft':
                case 'KeyA': moveLeft.current = true; break;
                case 'ArrowDown':
                case 'KeyS': moveBackward.current = true; break;
                case 'ArrowRight':
                case 'KeyD': moveRight.current = true; break;
                case 'Escape': onExit(); break;
            }
        };
        const onKeyUp = (event: KeyboardEvent) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': moveForward.current = false; break;
                case 'ArrowLeft':
                case 'KeyA': moveLeft.current = false; break;
                case 'ArrowDown':
                case 'KeyS': moveBackward.current = false; break;
                case 'ArrowRight':
                case 'KeyD': moveRight.current = false; break;
            }
        };

        const onMouseDown = (event: MouseEvent) => {
            if (!controlsRef.current.enabled) return;

            if (event.button === 2) { // Right click
                isRightMouseDown.current = true;
                if (gl.domElement) gl.domElement.style.cursor = 'grabbing';
            }
            if (event.button === 0) { // Left click
                isLeftMouseDown.current = true;
                if (gl.domElement) gl.domElement.style.cursor = 'grabbing';
            }
        };

        const onMouseUp = (event: MouseEvent) => {
            if (event.button === 2) {
                isRightMouseDown.current = false;
            }
            if (event.button === 0) {
                isLeftMouseDown.current = false;
            }
            if (!isRightMouseDown.current && !isLeftMouseDown.current) {
                if (gl.domElement) gl.domElement.style.cursor = 'default';
            }
        };

        const onMouseMove = (event: MouseEvent) => {
            if (!controlsRef.current.enabled) {
                isRightMouseDown.current = false;
                isLeftMouseDown.current = false;
                return;
            }

            if (isRightMouseDown.current || isLeftMouseDown.current) {
                const euler = new THREE.Euler(0, 0, 0, 'YXZ');
                euler.setFromQuaternion(camera.quaternion);

                euler.y -= event.movementX * 0.002;
                euler.x -= event.movementY * 0.002;

                // Clamp vertical rotation
                euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.x));

                camera.quaternion.setFromEuler(euler);
            }
        };

        // Prevent context menu on right click
        const onContextMenu = (e: Event) => e.preventDefault();

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        gl.domElement.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mouseup', onMouseUp);
        window.addEventListener('mousemove', onMouseMove);
        gl.domElement.addEventListener('contextmenu', onContextMenu);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('keyup', onKeyUp);
            gl.domElement.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mouseup', onMouseUp);
            window.removeEventListener('mousemove', onMouseMove);
            gl.domElement.removeEventListener('contextmenu', onContextMenu);
            if (gl.domElement) gl.domElement.style.cursor = 'default';
        };
    }, [camera, gl, onExit]);

    useFrame((state, delta) => {
        // Get forward vector projected on XZ
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        forward.y = 0;
        forward.normalize();

        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        right.y = 0;
        right.normalize();

        const moveVec = new THREE.Vector3();
        if (moveForward.current) moveVec.add(forward);
        if (moveBackward.current) moveVec.sub(forward);
        if (moveRight.current) moveVec.add(right);
        if (moveLeft.current) moveVec.sub(right);

        if (moveVec.lengthSq() > 0) {
            moveVec.normalize().multiplyScalar(speed * delta);
            camera.position.add(moveVec);
        }
    });

    return null;
}

export interface Scene3DHandle {
    resetCamera: () => void;
    setTopView: () => void;
    setIsometricView: () => void;
    enableWalkMode: () => void;
    exportGLB: () => Promise<void>;
}

const Scene3D = forwardRef<Scene3DHandle>((props, ref) => {
    const { selectedFurnitureId, setSelectedFurnitureId } = useAppStore();
    const [controls, setControls] = useState<any>(null);
    const [isWalking, setIsWalking] = useState(false);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const sceneGroupRef = useRef<THREE.Group>(null);
    const walkControlsRef = useRef({ enabled: true });

    useImperativeHandle(ref, () => ({
        resetCamera: () => {
            if (controls && cameraRef.current) {
                controls.reset();
            }
        },
        setTopView: () => {
            if (controls && cameraRef.current) {
                const camera = cameraRef.current;
                camera.position.set(0, 80, 0);
                camera.lookAt(0, 0, 0);
                controls.update();
            }
        },
        setIsometricView: () => {
            if (controls && cameraRef.current) {
                const camera = cameraRef.current;
                const distance = 50;
                camera.position.set(distance, distance, distance);
                camera.lookAt(0, 0, 0);
                controls.update();
            }
        },
        enableWalkMode: () => {
            setIsWalking(true);
            // Position camera at human height inside the model (approx center)
            if (cameraRef.current) {
                cameraRef.current.position.set(0, 5, 0); // 5ft height
                cameraRef.current.lookAt(0, 5, 10);
            }
        },
        exportGLB: async () => {
            if (sceneGroupRef.current) {
                try {
                    await glbExporter.exportSceneToGLB(sceneGroupRef.current, 'floor-plan.glb');
                } catch (error) {
                    console.error('Failed to export GLB:', error);
                    throw error;
                }
            } else {
                throw new Error('No scene to export');
            }
        }
    }));

    return (
        <div className="w-full h-full relative">
            <Canvas
                camera={{ position: [40, 40, 40], fov: 50 }}
                className="bg-gradient-to-b from-gray-100 to-gray-200"
                shadows
                onCreated={({ camera }) => {
                    if (camera instanceof THREE.PerspectiveCamera) {
                        cameraRef.current = camera;
                    }
                }}
            >
                {/* Deselect furniture when clicking background */}
                <mesh
                    visible={false}
                    onClick={() => setSelectedFurnitureId(null)}
                    position={[0, 0, 0]}
                    rotation={[-Math.PI / 2, 0, 0]}
                >
                    <planeGeometry args={[1000, 1000]} />
                </mesh>

                {/* Lighting */}
                <ambientLight intensity={0.5} />
                <directionalLight
                    position={[20, 30, 10]}
                    intensity={0.8}
                    castShadow
                    shadow-mapSize-width={2048}
                    shadow-mapSize-height={2048}
                />
                <directionalLight position={[-10, 20, -10]} intensity={0.3} />

                {/* Grid and Axes */}
                <Grid
                    args={[100, 100]}
                    cellSize={1}
                    cellThickness={0.5}
                    cellColor="#999999"
                    sectionSize={10}
                    sectionThickness={1}
                    sectionColor="#666666"
                    fadeDistance={100}
                    fadeStrength={1}
                    position={[0, -0.01, 0]}
                />
                <axesHelper args={[5]} />


                {/* Controls */}
                {isWalking ? (
                    <WalkModeController onExit={() => setIsWalking(false)} controlsRef={walkControlsRef} />
                ) : (
                    <CameraController onReady={setControls} />
                )}

                {/* Stats for performance monitoring */}
                <Stats />

                {/* Scene content */}
                <SceneContent sceneGroupRef={sceneGroupRef} />

                {/* Manual Furniture Layer */}
                <ManualFurnitureLayer
                    selectedId={selectedFurnitureId}
                    onSelectFurniture={setSelectedFurnitureId}
                    orbitControls={isWalking ? walkControlsRef.current : controls}
                />
            </Canvas>

            {/* Instructions overlay */}
            <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg shadow-lg p-3 text-xs text-gray-700">
                <p className="font-semibold mb-1">Controls:</p>
                {isWalking ? (
                    <>
                        <p className="text-blue-600 font-bold">Walking Mode Active</p>
                        <p>⌨️ WASD: Move</p>
                        <p>🖱️ Left/Right Drag: Look Around</p>
                        <p>🖱️ Click Furniture: Select/Move</p>
                        <p>⌨️ ESC: Exit Walk Mode</p>
                    </>
                ) : (
                    <>
                        <p>🖱️ Left Click + Drag: Rotate</p>
                        <p>🖱️ Right Click + Drag: Pan</p>
                        <p>🖱️ Scroll: Zoom</p>
                    </>
                )}
            </div>
        </div>
    );
});

Scene3D.displayName = 'Scene3D';

export default Scene3D;
