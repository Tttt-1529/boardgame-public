// Base-game physical components. Evidence and numbering: docs/MARKETING-COMPONENTS.md.
// For airplanes w is the fly-over width, h is the two-square off-board depth.
export const MARKETING_TILES = [
 [1,'radio',1,1],[2,'radio',1,1],[3,'radio',1,1],
 [4,'airplane',1,2],[5,'airplane',3,2],[6,'airplane',5,2],
 [7,'mailbox',2,2],[8,'mailbox',2,2],[9,'mailbox',1,1],[10,'mailbox',1,1],
 [11,'billboard',3,2],[12,'billboard',2,2],[13,'billboard',3,1],
 [14,'billboard',2,1],[15,'billboard',1,1],[16,'billboard',1,1],
].map(([id,kind,w,h])=>Object.freeze({id,kind,w,h}));
Object.freeze(MARKETING_TILES);
