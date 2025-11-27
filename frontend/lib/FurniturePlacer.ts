import * as THREE from 'three';
import { Room } from './types';

export interface FurnitureItem {
    id: string;
    type: string;
    category: 'seating' | 'table' | 'storage' | 'bed' | 'appliance' | 'sanitary';
    dimensions: { width: number; height: number; depth: number };
    position: { x: number; y: number; z: number };
    rotation: number;
    color: string;
}

const FURNITURE_CATALOG = {
    living_room: [
        { type: 'sofa', category: 'seating', width: 2.2, height: 0.8, depth: 0.9, color: '#5D4037' },
        { type: 'coffee_table', category: 'table', width: 1.2, height: 0.4, depth: 0.6, color: '#8D6E63' },
        { type: 'tv_stand', category: 'storage', width: 1.8, height: 0.5, depth: 0.4, color: '#4E342E' },
    ],
    bedroom: [
        { type: 'bed', category: 'bed', width: 1.6, height: 0.6, depth: 2.0, color: '#1A237E' },
        { type: 'nightstand', category: 'storage', width: 0.5, height: 0.5, depth: 0.4, color: '#3949AB' },
        { type: 'wardrobe', category: 'storage', width: 1.2, height: 2.0, depth: 0.6, color: '#5C6BC0' },
    ],
    kitchen: [
        { type: 'counter', category: 'storage', width: 3.0, height: 0.9, depth: 0.6, color: '#E0E0E0' },
        { type: 'table', category: 'table', width: 1.5, height: 0.75, depth: 0.9, color: '#F5F5F5' },
    ],
    bathroom: [
        { type: 'toilet', category: 'sanitary', width: 0.5, height: 0.8, depth: 0.7, color: '#FFFFFF' },
        { type: 'shower', category: 'sanitary', width: 0.9, height: 2.0, depth: 0.9, color: '#B3E5FC' },
    ]
};

export class FurniturePlacer {
    static placeFurniture(rooms: Room[]): FurnitureItem[] {
        const furniture: FurnitureItem[] = [];

        rooms.forEach((room, index) => {
            const roomType = this.identifyRoomType(room);
            const items = this.generateLayoutForRoom(room, roomType, index);
            furniture.push(...items);
        });

        return furniture;
    }

    private static identifyRoomType(room: Room): 'living_room' | 'bedroom' | 'kitchen' | 'bathroom' {
        // Simple heuristic based on area
        // In a real app, this would use ML or labels from the backend
        if (room.area > 250) return 'living_room';
        if (room.area > 120) return 'bedroom';
        if (room.area > 80) return 'kitchen';
        return 'bathroom';
    }

    private static generateLayoutForRoom(room: Room, type: string, roomIndex: number): FurnitureItem[] {
        const items: FurnitureItem[] = [];
        const catalog = FURNITURE_CATALOG[type as keyof typeof FURNITURE_CATALOG];

        if (!catalog) return items;

        // Calculate room center and bounds
        const xs = room.bounds.map(p => p.x);
        const ys = room.bounds.map(p => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        // Simple placement strategy: Place main item in center, others around
        const mainItem = catalog[0]; // e.g., Sofa or Bed

        items.push({
            id: `furn_${roomIndex}_main`,
            type: mainItem.type,
            category: mainItem.category as any,
            dimensions: { width: mainItem.width, height: mainItem.height, depth: mainItem.depth },
            position: { x: centerX, y: mainItem.height / 2, z: centerY },
            rotation: 0,
            color: mainItem.color
        });

        // Place secondary item if room is large enough
        if (catalog.length > 1 && room.area > 100) {
            const secondItem = catalog[1];
            items.push({
                id: `furn_${roomIndex}_sec`,
                type: secondItem.type,
                category: secondItem.category as any,
                dimensions: { width: secondItem.width, height: secondItem.height, depth: secondItem.depth },
                position: { x: centerX + 2, y: secondItem.height / 2, z: centerY }, // Offset by 2 units
                rotation: 0,
                color: secondItem.color
            });
        }

        return items;
    }
}
