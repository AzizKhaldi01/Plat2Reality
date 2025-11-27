export interface Wall {
    id: string;
    start: { x: number; y: number };
    end: { x: number; y: number };
    thickness: number;
    height: number;
    type?: string;
}

export interface Room {
    id: string;
    bounds: { x: number; y: number }[];
    area: number;
}

export interface Door {
    id: string;
    position: { x: number; y: number };
    width: number;
    height?: number;
    wallId?: string;
    type?: string;
}

export interface Window {
    id: string;
    position: { x: number; y: number };
    width: number;
    height?: number;
    wallId?: string;
    type?: string;
}
