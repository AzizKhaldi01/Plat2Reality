"use client"
import React, { useRef, useState, useEffect, Suspense } from 'react';
import { useThree, useLoader } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { useAppStore } from '@/lib/store';
import { ManualFurnitureItem } from '@/lib/furniture-manager';

interface InteractiveFurnitureProps {
    item: ManualFurnitureItem;
    isSelected: boolean;
    onSelect: () => void;
    orbitControls: any;
}

function GLBModel({ url, onLoad }: { url: string; onLoad: (object: THREE.Object3D) => void }) {
    const gltf = useLoader(GLTFLoader, url);

    useEffect(() => {
        if (gltf.scene) {
            // Scale the model to fit
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 2 / maxDim; // Scale to approximately 2 units
            gltf.scene.scale.setScalar(scale);

            // Center the model
            box.setFromObject(gltf.scene);
            const center = box.getCenter(new THREE.Vector3());
            gltf.scene.position.sub(center);

            onLoad(gltf.scene);
        }
    }, [gltf, onLoad]);

    return <primitive object={gltf.scene} />;
}

export function InteractiveFurniture({ item, isSelected, onSelect, orbitControls }: InteractiveFurnitureProps) {
    const meshRef = useRef<THREE.Group>(null);
    const transformRef = useRef<any>(null);
    const { updateManualFurnitureItem, transformMode } = useAppStore();
    const { camera, gl } = useThree();
    const [modelLoaded, setModelLoaded] = useState(false);

    // Handle rotation - can be number or object
    const rotation = typeof item.rotation === 'number'
        ? [0, item.rotation, 0] as [number, number, number]
        : [item.rotation.x, item.rotation.y, item.rotation.z] as [number, number, number];

    // Get dimensions from either dimensions or scale
    const width = item.dimensions?.width || item.scale?.x || 1;
    const height = item.dimensions?.height || item.scale?.y || 1;
    const depth = item.dimensions?.depth || item.scale?.z || 1;

    // Update position/rotation when transform changes
    const handleTransformChange = () => {
        if (meshRef.current) {
            // Constrain Y for translation to keep it on floor
            if (transformMode === 'translate') {
                meshRef.current.position.y = height / 2;
            }

            const pos = meshRef.current.position;
            const rot = meshRef.current.rotation;

            updateManualFurnitureItem(item.id, {
                position: { x: pos.x, y: pos.y, z: pos.z },
                rotation: typeof item.rotation === 'number' ? rot.y : { x: rot.x, y: rot.y, z: rot.z },
            });
        }
    };

    return (
        <group
            ref={meshRef}
            position={[item.position.x, item.position.y, item.position.z]}
            rotation={rotation}
            onClick={(e) => {
                e.stopPropagation();
                onSelect();
            }}
        >
            {/* Load GLB model if URL is provided, otherwise show cube */}
            {item.glbUrl ? (
                <Suspense fallback={
                    <mesh castShadow receiveShadow>
                        <boxGeometry args={[width, height, depth]} />
                        <meshStandardMaterial
                            color={0x888888}
                            opacity={0.5}
                            transparent
                        />
                    </mesh>
                }>
                    <GLBModel
                        url={item.glbUrl}
                        onLoad={() => setModelLoaded(true)}
                    />
                </Suspense>
            ) : (
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[width, height, depth]} />
                    <meshStandardMaterial
                        color={isSelected ? 0x00ff00 : item.color}
                        roughness={0.7}
                        metalness={0.2}
                        emissive={isSelected ? 0x004400 : 0x000000}
                    />
                </mesh>
            )}

            {isSelected && meshRef.current && (
                <TransformControls
                    ref={transformRef}
                    object={meshRef.current}
                    mode={transformMode}
                    showY={transformMode === 'rotate'} // Hide Y axis for translation
                    onChange={handleTransformChange}
                    onMouseDown={() => {
                        // Disable orbit controls while transforming
                        if (orbitControls) orbitControls.enabled = false;
                        if (gl.domElement) {
                            gl.domElement.style.cursor = 'move';
                        }
                    }}
                    onMouseUp={() => {
                        if (orbitControls) orbitControls.enabled = true;
                        if (gl.domElement) {
                            gl.domElement.style.cursor = 'default';
                        }
                    }}
                />
            )}
        </group>
    );
}

interface ManualFurnitureLayerProps {
    selectedId: string | null;
    onSelectFurniture: (id: string | null) => void;
    orbitControls: any;
}

export function ManualFurnitureLayer({ selectedId, onSelectFurniture, orbitControls }: ManualFurnitureLayerProps) {
    const { manualFurniture } = useAppStore();

    return (
        <>
            {manualFurniture.map((item: ManualFurnitureItem) => (
                <InteractiveFurniture
                    key={item.id}
                    item={item}
                    isSelected={selectedId === item.id}
                    onSelect={() => onSelectFurniture(item.id)}
                    orbitControls={orbitControls}
                />
            ))}
        </>
    );
}
