import { create } from "zustand";

type UIState = {
  selectedQueryId: string | null;
  editMode: boolean;
  setSelectedQueryId: (id: string | null) => void;
  setEditMode: (mode: boolean) => void;
};

export const useUIStore = create<UIState>((set) => ({
  selectedQueryId: null,
  editMode: false,
  setSelectedQueryId: (id) => set({ selectedQueryId: id, editMode: false }),
  setEditMode: (editMode) => set({ editMode }),
}));
