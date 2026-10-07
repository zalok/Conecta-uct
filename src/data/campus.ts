// Cambiar el id al sustituir el plano: las posiciones anteriores no se migran.
export const campus = {
  id: 'campus-provisional-v1',
  name: 'Campus provisional',
  image: '/maps/campus-provisional.svg',
  width: 1000,
  height: 700,
};

export interface Building {
  id: string;
  mapId: string;
  name: string;
  x: number;
  y: number;
  photo?: Blob;
}
