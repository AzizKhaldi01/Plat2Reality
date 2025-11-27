import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface Settings {
    wallHeight: number; // feet
    wallThickness: number; // inches
    showCeiling: boolean;
    showMeasurements: boolean;
    materialPreset: string;
    showFurniture: boolean;
    designConfig: any | null;
}

export interface AppState {
    uploadedFileId: string | null;
    setUploadedFileId: (id: string) => void;
    settings: Settings;
    updateSettings: (partial: Partial<Settings>) => void;
    // Model data after processing
    modelData: any | null;
    setModelData: (data: any) => void;
    // Manual furniture items
    manualFurniture: any[];
    setManualFurniture: (items: any[]) => void;
    addManualFurnitureItem: (item: any) => void;
    removeManualFurnitureItem: (id: string) => void;
    updateManualFurnitureItem: (id: string, updates: any) => void;
    // Selection state
    selectedFurnitureId: string | null;
    setSelectedFurnitureId: (id: string | null) => void;
    // Transform mode
    transformMode: 'translate' | 'rotate';
    setTransformMode: (mode: 'translate' | 'rotate') => void;
}

export const useAppStore = create<AppState>()(
    devtools((set) => ({
        uploadedFileId: null,
        setUploadedFileId: (id) => set({ uploadedFileId: id }),
        settings: {
            wallHeight: 9,
            wallThickness: 0.5,
            showCeiling: true,
            showMeasurements: true,
            materialPreset: 'default',
            showFurniture: true,
            designConfig: null,
        },
        updateSettings: (partial) => set((state) => ({ settings: { ...state.settings, ...partial } })),
        modelData: null,
        setModelData: (data) => set({ modelData: data }),
        manualFurniture: [],
        setManualFurniture: (items) => set({ manualFurniture: items }),
        addManualFurnitureItem: (item) => set((state) => ({ manualFurniture: [...state.manualFurniture, item] })),
        removeManualFurnitureItem: (id) => set((state) => ({
            manualFurniture: state.manualFurniture.filter((item: any) => item.id !== id)
        })),
        updateManualFurnitureItem: (id, updates) => set((state) => ({
            manualFurniture: state.manualFurniture.map((item: any) =>
                item.id === id ? { ...item, ...updates } : item
            )
        })),
        selectedFurnitureId: null,
        setSelectedFurnitureId: (id) => set({ selectedFurnitureId: id }),
        transformMode: 'translate',
        setTransformMode: (mode) => set({ transformMode: mode }),
    }))
);
