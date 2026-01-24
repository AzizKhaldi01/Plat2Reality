import * as THREE from 'three';
import { BufferGeometry, Mesh, MeshStandardMaterial } from 'three';
import { Wall, Room, Door, Window } from './types';
import { FurniturePlacer } from './FurniturePlacer';
import { Settings } from './store';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Map AI furniture types to local GLB files (fallback)
const MODEL_MAP: Record<string, string> = {
    'bed': '/models/bed.glb',
    'sofa': '/models/chair.glb',
    'chair': '/models/chair.glb',
    'table': '/models/table.glb',
    'dining_table': '/models/table.glb',
    'nightstand': '/models/table.glb',
};

const loader = new GLTFLoader();

/**
 * Generate Three.js meshes from the processed floor plan data.
 */
export function buildSceneFromData(data: any, settings?: Settings) {
    const group = new THREE.Group();
    const design = settings?.designConfig;

    // Helper to get color from design or default
    const getColor = (type: 'walls' | 'floor', defaultColor: number, room?: any) => {
        if (room?.ai_materials) {
            if (type === 'walls' && room.ai_materials.wallColor) return room.ai_materials.wallColor;
            if (type === 'floor' && room.ai_materials.floorColor) return room.ai_materials.floorColor;
        }
        if (design && design.materials[type]) {
            return design.materials[type];
        }
        return defaultColor;
    };

    // 1. Calculate Bounds and Scale
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    // Use walls to determine bounds
    if (data.walls && data.walls.length > 0) {
        data.walls.forEach((w: any) => {
            minX = Math.min(minX, w.start.x, w.end.x);
            maxX = Math.max(maxX, w.start.x, w.end.x);
            minY = Math.min(minY, w.start.y, w.end.y);
            maxY = Math.max(maxY, w.start.y, w.end.y);
        });
    } else if (data.rooms && data.rooms.length > 0) {
        // Fallback to rooms
        const xs = data.rooms.flatMap((r: any) => r.bounds.map((p: any) => p.x));
        const ys = data.rooms.flatMap((r: any) => r.bounds.map((p: any) => p.y));
        minX = Math.min(...xs);
        maxX = Math.max(...xs);
        minY = Math.min(...ys);
        maxY = Math.max(...ys);
    } else {
        return group; // Empty data
    }

    const width = maxX - minX;
    const depth = maxY - minY;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    // Target width in units (feet). Let's say 60ft for a typical view.
    // If width is 0 (single point), default to scale 1
    const TARGET_WIDTH = 60;
    const scale = width > 0 ? TARGET_WIDTH / width : 1;

    // Helper to transform coordinates
    const transformX = (x: number) => (x - centerX) * scale;
    const transformZ = (y: number) => (y - centerY) * scale;
    const scaleDim = (d: number) => d * scale;

    // Walls
    const globalWallColor = data.ai_config?.global_settings?.globalWallColor;

    data.walls?.forEach((wall: any) => {
        const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y) * scale;
        const height = settings?.wallHeight || 9;
        const wallThickness = settings ? settings.wallThickness / 12 : (wall.thickness || 0.5);

        const geometry = new THREE.BoxGeometry(
            length,
            height,
            wallThickness
        );

        const color = globalWallColor || getColor('walls', 0xf5f5f5);
        const material = new THREE.MeshStandardMaterial({ color });
        const mesh = new Mesh(geometry, material);

        // Position
        const midX = transformX((wall.start.x + wall.end.x) / 2);
        const midZ = transformZ((wall.start.y + wall.end.y) / 2);
        mesh.position.set(midX, height / 2, midZ);

        // Rotate
        const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
        mesh.rotation.y = -angle;
        group.add(mesh);
    });

    // Floors & Ceilings
    if (data.rooms && data.rooms.length > 0) {
        // We create a floor PER ROOM to allow different materials
        data.rooms.forEach((room: any) => {
            if (room.bounds && room.bounds.length > 2) {
                const shape = new THREE.Shape();
                const start = room.bounds[0];
                shape.moveTo(transformX(start.x), transformZ(start.y));

                for (let i = 1; i < room.bounds.length; i++) {
                    const p = room.bounds[i];
                    shape.lineTo(transformX(p.x), transformZ(p.y));
                }

                const geometry = new THREE.ShapeGeometry(shape);
                const color = getColor('floor', 0xd2b48c, room);
                const material = new THREE.MeshStandardMaterial({
                    color,
                    side: THREE.DoubleSide,
                    roughness: 0.8
                });

                const mesh = new Mesh(geometry, material);
                mesh.rotation.x = Math.PI / 2; // Rotate to XZ plane
                mesh.position.y = 0.02; // Slightly above zero to avoid z-fighting with grid
                group.add(mesh);

                // Add room label if room has a label
                if (room.label) {
                    // Calculate room center
                    const centerX = room.bounds.reduce((sum: number, p: any) => sum + p.x, 0) / room.bounds.length;
                    const centerY = room.bounds.reduce((sum: number, p: any) => sum + p.y, 0) / room.bounds.length;

                    const labelX = transformX(centerX);
                    const labelZ = transformZ(centerY);

                    // Create text sprite
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d');
                    if (context) {
                        canvas.width = 512;
                        canvas.height = 128;

                        // Background
                        context.fillStyle = 'rgba(255, 255, 255, 0.9)';
                        context.roundRect(0, 0, canvas.width, canvas.height, 20);
                        context.fill();

                        // Border
                        context.strokeStyle = '#3b82f6';
                        context.lineWidth = 4;
                        context.roundRect(0, 0, canvas.width, canvas.height, 20);
                        context.stroke();

                        // Text
                        context.fillStyle = '#1e293b';
                        context.font = 'bold 48px Arial, sans-serif';
                        context.textAlign = 'center';
                        context.textBaseline = 'middle';
                        context.fillText(room.label.toUpperCase(), canvas.width / 2, canvas.height / 2);

                        // Create texture from canvas
                        const texture = new THREE.CanvasTexture(canvas);
                        texture.needsUpdate = true;

                        // Create sprite
                        const spriteMaterial = new THREE.SpriteMaterial({
                            map: texture,
                            transparent: true,
                            depthTest: false,
                            depthWrite: false
                        });

                        const sprite = new THREE.Sprite(spriteMaterial);
                        sprite.position.set(labelX, 0.1, labelZ); // Slightly above floor
                        sprite.scale.set(8, 2, 1); // Adjust size as needed

                        group.add(sprite);
                    }
                }
            }
        });


        // Add a base floor for gaps
        const scaledWidth = width * scale;
        const scaledDepth = depth * scale;
        const baseFloor = new Mesh(
            new THREE.PlaneGeometry(scaledWidth * 1.5, scaledDepth * 1.5),
            new THREE.MeshStandardMaterial({ color: 0xeeeeee, side: THREE.DoubleSide })
        );
        baseFloor.rotation.x = -Math.PI / 2;
        baseFloor.position.y = -0.01;
        group.add(baseFloor);

        // Ceilings
        if (settings?.showCeiling) {
            const ceilingMat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                side: THREE.DoubleSide
            });
            const ceilingGeom = new THREE.PlaneGeometry(scaledWidth, scaledDepth);

            const ceiling = new Mesh(ceilingGeom, ceilingMat);
            ceiling.rotation.x = Math.PI / 2;
            ceiling.position.set(0, settings.wallHeight || 9, 0);
            group.add(ceiling);
        }

        // Furniture Placement
        if (settings?.showFurniture) {
            data.rooms.forEach((room: any) => {
                let furnitureItems: any[] = [];

                if (room.ai_furniture && room.ai_furniture.length > 0) {
                    // Use AI furniture
                    const roomCenter = {
                        x: (Math.min(...room.bounds.map((p: any) => p.x)) + Math.max(...room.bounds.map((p: any) => p.x))) / 2,
                        y: (Math.min(...room.bounds.map((p: any) => p.y)) + Math.max(...room.bounds.map((p: any) => p.y))) / 2
                    };

                    furnitureItems = room.ai_furniture.map((item: any, idx: number) => {
                        let posX, posY, posZ;

                        if (item.position) {
                            const centerSceneX = transformX(roomCenter.x);
                            const centerSceneZ = transformZ(roomCenter.y);

                            posX = centerSceneX + (item.position.x || 0);
                            posY = (item.dimensions?.height || 2) / 2;
                            posZ = centerSceneZ + (item.position.z || 0);
                        } else {
                            posX = transformX(roomCenter.x + (idx % 2 === 0 ? idx * 20 : -idx * 20));
                            posY = (item.dimensions?.height || 2) / 2;
                            posZ = transformZ(roomCenter.y + (idx % 3 === 0 ? idx * 20 : -idx * 20));
                        }

                        return {
                            ...item,
                            id: `ai_furn_${room.id}_${idx}`,
                            dimensions: item.dimensions,
                            position: { x: posX, y: posY, z: posZ },
                            rotation: 0
                        };
                    });
                }

                // If we have AI items, render them
                if (furnitureItems.length > 0) {
                    furnitureItems.forEach(item => {
                        const w = item.dimensions?.width || 2;
                        const h = item.dimensions?.height || 2;
                        const d = item.dimensions?.depth || 2;

                        // Check if we have a model for this type
                        let modelPath = null;
                        for (const key in MODEL_MAP) {
                            if (item.type.toLowerCase().includes(key) || item.category.toLowerCase().includes(key)) {
                                modelPath = MODEL_MAP[key];
                                break;
                            }
                        }

                        const createPrimitivePlaceholder = (item: any, w: number, h: number, d: number) => {
                            let geometry: THREE.BufferGeometry;
                            if (item.category === 'table' || item.type.includes('table')) {
                                geometry = new THREE.CylinderGeometry(w / 2, w / 2, h, 32);
                            } else {
                                geometry = new THREE.BoxGeometry(w, h, d);
                            }

                            const material = new THREE.MeshStandardMaterial({ color: item.color || 0x888888 });
                            const mesh = new Mesh(geometry, material);

                            mesh.position.set(item.position.x, item.position.y, item.position.z);
                            mesh.userData = { ...item };
                            group.add(mesh);
                        };

                        if (modelPath) {
                            // Load GLB
                            loader.load(
                                modelPath,
                                (gltf: any) => {
                                    const model = gltf.scene;

                                    // Compute bounding box
                                    const box = new THREE.Box3().setFromObject(model);
                                    const size = new THREE.Vector3();
                                    box.getSize(size);

                                    // Calculate scale factors
                                    const scaleX = size.x > 0 ? w / size.x : 1;
                                    const scaleY = size.y > 0 ? h / size.y : 1;
                                    const scaleZ = size.z > 0 ? d / size.z : 1;

                                    model.scale.set(scaleX, scaleY, scaleZ);
                                    model.position.set(item.position.x, item.position.y - h / 2, item.position.z);

                                    // Apply color
                                    if (item.color) {
                                        model.traverse((child: any) => {
                                            if ((child as THREE.Mesh).isMesh) {
                                                const m = child as THREE.Mesh;
                                                if (Array.isArray(m.material)) {
                                                    m.material = m.material.map(mat => mat.clone());
                                                    (m.material as THREE.MeshStandardMaterial[]).forEach(mat => mat.color.set(item.color));
                                                } else {
                                                    m.material = (m.material as THREE.Material).clone();
                                                    (m.material as THREE.MeshStandardMaterial).color.set(item.color);
                                                }
                                            }
                                        });
                                    }

                                    model.userData = { ...item };
                                    group.add(model);
                                },
                                undefined,
                                (error: any) => {
                                    console.error('Error loading model:', error);
                                    createPrimitivePlaceholder(item, w, h, d);
                                }
                            );
                        } else {
                            createPrimitivePlaceholder(item, w, h, d);
                        }
                    });
                }
            });

            // Fallback to heuristic if no AI furniture in ANY room
            const hasAiFurniture = data.rooms.some((r: any) => r.ai_furniture?.length > 0);

            if (!hasAiFurniture) {
                const furnitureItems = FurniturePlacer.placeFurniture(data.rooms);
                furnitureItems.forEach(item => {
                    const M2FT = 3.28;
                    let geometry: THREE.BufferGeometry;
                    switch (item.category) {
                        case 'table':
                            geometry = new THREE.CylinderGeometry(
                                (item.dimensions.width * M2FT) / 2,
                                (item.dimensions.width * M2FT) / 2,
                                item.dimensions.height * M2FT,
                                32
                            );
                            break;
                        default:
                            geometry = new THREE.BoxGeometry(
                                item.dimensions.width * M2FT,
                                item.dimensions.height * M2FT,
                                item.dimensions.depth * M2FT
                            );
                    }

                    let color = item.color;
                    if (design) {
                        if (item.id.includes('main')) color = design.materials.furniture_primary;
                        else color = design.materials.furniture_secondary;
                    }

                    const material = new THREE.MeshStandardMaterial({ color });
                    const mesh = new Mesh(geometry, material);

                    const fX = transformX(item.position.x);
                    const fZ = transformZ(item.position.z);
                    const fY = item.position.y * M2FT;

                    mesh.position.set(fX, fY, fZ);
                    mesh.rotation.y = item.rotation;
                    mesh.userData = { ...item };
                    group.add(mesh);
                });
            }
        }

        // Lights
        data.rooms?.forEach((room: any) => {
            if (room.lights) {
                room.lights.forEach((light: any) => {
                    const color = light.color || 0xffffff;
                    const intensity = (light.intensity || 0.5) * 2;

                    const l = new THREE.PointLight(color, intensity, 20);

                    const roomCenter = {
                        x: (Math.min(...room.bounds.map((p: any) => p.x)) + Math.max(...room.bounds.map((p: any) => p.x))) / 2,
                        y: (Math.min(...room.bounds.map((p: any) => p.y)) + Math.max(...room.bounds.map((p: any) => p.y))) / 2
                    };

                    const lX = transformX(roomCenter.x + (light.position?.x || 0));
                    const lZ = transformZ(roomCenter.y + (light.position?.z || 0));
                    const lY = settings?.wallHeight ? settings.wallHeight - 1 : 8;

                    l.position.set(lX, lY, lZ);

                    const bulb = new Mesh(
                        new THREE.SphereGeometry(0.5, 8, 8),
                        new THREE.MeshBasicMaterial({ color: color })
                    );
                    bulb.position.copy(l.position);
                    group.add(bulb);
                    group.add(l);
                });
            }
        });
    }

    // Doors
    data.doors?.forEach((door: any) => {
        const dWidth = (door.width || 30) * scale;
        const geometry = new THREE.BoxGeometry(dWidth, 7, 0.2);
        const material = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
        const mesh = new Mesh(geometry, material);

        const dX = transformX(door.position.x);
        const dZ = transformZ(door.position.y);

        mesh.position.set(dX, 3.5, dZ);
        group.add(mesh);
    });

    // Windows
    data.windows?.forEach((win: any) => {
        const wWidth = (win.width || 40) * scale;
        const geometry = new THREE.PlaneGeometry(wWidth, 4);
        const material = new THREE.MeshStandardMaterial({ color: 0xadd8e6, transparent: true, opacity: 0.3 });
        const mesh = new Mesh(geometry, material);

        const wX = transformX(win.position.x);
        const wZ = transformZ(win.position.y);

        mesh.position.set(wX, 5, wZ);
        group.add(mesh);
    });

    return group;
}
