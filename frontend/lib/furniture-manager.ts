import * as THREE from 'three';

export interface ManualFurnitureItem {
    id: string;
    type: 'cube' | 'chair' | 'table' | 'bed' | 'sofa' | 'custom' | string;
    category?: string;
    position: { x: number; y: number; z: number };
    rotation: number | { x: number; y: number; z: number };
    scale?: { x: number; y: number; z: number };
    dimensions?: { width: number; height: number; depth: number };
    color: number;
    glbUrl?: string;
    sketchfabData?: any;
    wayfairData?: any;
}

export class FurnitureManager {
    private items: Map<string, ManualFurnitureItem> = new Map();
    private nextId = 1;

    addFurniture(type: ManualFurnitureItem['type'], position?: { x: number; y: number; z: number }): ManualFurnitureItem {
        const id = `furniture_${this.nextId++}`;

        // Default sizes for different furniture types
        const defaultScales: Record<ManualFurnitureItem['type'], { x: number; y: number; z: number }> = {
            cube: { x: 2, y: 2, z: 2 },
            chair: { x: 1.5, y: 2, z: 1.5 },
            table: { x: 3, y: 2.5, z: 2 },
            bed: { x: 5, y: 1.5, z: 6 },
            sofa: { x: 6, y: 2.5, z: 2.5 },
        };

        const defaultColors: Record<ManualFurnitureItem['type'], number> = {
            cube: 0x888888,
            chair: 0x8B4513,
            table: 0xA0522D,
            bed: 0x4169E1,
            sofa: 0x2F4F4F,
        };

        const item: ManualFurnitureItem = {
            id,
            type,
            position: position || { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            scale: defaultScales[type],
            color: defaultColors[type],
        };

        this.items.set(id, item);
        return item;
    }

    removeFurniture(id: string): boolean {
        return this.items.delete(id);
    }

    updateFurniture(id: string, updates: Partial<ManualFurnitureItem>): void {
        const item = this.items.get(id);
        if (item) {
            Object.assign(item, updates);
        }
    }

    getFurniture(id: string): ManualFurnitureItem | undefined {
        return this.items.get(id);
    }

    getAllFurniture(): ManualFurnitureItem[] {
        return Array.from(this.items.values());
    }

    clear(): void {
        this.items.clear();
        this.nextId = 1;
    }

    createMesh(item: ManualFurnitureItem): THREE.Mesh {
        const scale = item.scale ?? { x: 1, y: 1, z: 1 };
        const geometry = new THREE.BoxGeometry(scale.x, scale.y, scale.z);
        const material = new THREE.MeshStandardMaterial({
            color: item.color,
            roughness: 0.7,
            metalness: 0.2,
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(item.position.x, item.position.y, item.position.z);
        // A plain number is a turn around the vertical axis
        const rotation = typeof item.rotation === 'number' ? { x: 0, y: item.rotation, z: 0 } : item.rotation;
        mesh.rotation.set(rotation.x, rotation.y, rotation.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { furnitureId: item.id, isManualFurniture: true };

        return mesh;
    }
}

export const furnitureManager = new FurnitureManager();
