const TILE = 32;
const T_GROUND = 1;
const T_QUESTION = 2;
const T_BRICK = 3;
const T_COIN = 4;
const T_PIPE = 5;
const T_USED = 6;

const E_GOOMBA = 'goomba';
const E_PLATFORM = 'platform';
const E_FLAG = 'flag';

function simpleNoise(x){
  return Math.sin(x*0.07)*0.5 + Math.sin(x*0.13+2)*0.3 + Math.sin(x*0.03+5)*0.2;
}

const Level = (()=>{
  function generate(stageIndex){
    const cols = 220;
    const rows = 16;
    const tiles = new Map();
    const entities = [];

    // ground profile: row index of top solid tile per column
    const groundRow = [];
    for(let x=0; x<cols; x++){
      const n = simpleNoise(x + stageIndex*100);
      // base row 13, hills raise ground (lower row number), dips lower it (higher row)
      let gr = 13;
      if(n > 0.6) gr = 12;
      else if(n > 0.2) gr = 12;
      else if(n < -0.6) gr = 14;
      else if(n < -0.2) gr = 14;
      groundRow[x] = gr;
    }

    // fill solid ground
    for(let x=0; x<cols; x++){
      const gr = groundRow[x];
      for(let y=gr; y<rows; y++){
        tiles.set(`${x},${y}`, T_GROUND);
      }
    }

    // carve some floating platforms
    const platforms = [
      {x:6, y:10, w:4},
      {x:14, y:9, w:3},
      {x:26, y:11, w:4},
      {x:40, y:10, w:3},
      {x:52, y:9, w:4},
      {x:70, y:11, w:3},
      {x:90, y:10, w:4},
      {x:110, y:9, w:3},
      {x:130, y:11, w:4},
      {x:150, y:10, w:3},
      {x:170, y:9, w:4},
    ];
    for(const p of platforms){
      for(let x=p.x; x<p.x+p.w; x++){
        for(let y=p.y; y<p.y+1; y++){
          tiles.set(`${x},${y}`, T_GROUND);
        }
      }
    }

    // ?-blocks and coins
    const blockSpots = [8, 16, 30, 44, 58, 72, 86, 100, 114, 128, 142, 156, 170, 184];
    for(const bx of blockSpots){
      const by = groundRow[bx] - 2;
      if(by >= 0){
        tiles.set(`${bx},${by}`, T_QUESTION);
        // coin arc above some blocks
        if(bx % 3 === 0){
          tiles.set(`${bx},${by-1}`, T_COIN);
          tiles.set(`${bx+1},${by-1}`, T_COIN);
        }
      }
    }

    // pipes
    const pipeSpots = [22, 66, 110, 154];
    for(const px of pipeSpots){
      const gr = groundRow[px];
      for(let y=gr-2; y<gr; y++){
        tiles.set(`${px},${y}`, T_PIPE);
        tiles.set(`${px+1},${y}`, T_PIPE);
      }
    }

    // goombas
    const goombaSpots = [18, 48, 88, 128, 168, 198];
    for(const gx of goombaSpots){
      const gr = groundRow[gx];
      entities.push({type:E_GOOMBA, x:gx*TILE, y:(gr-1)*TILE, w:30, h:30, dx:0.9, startX:gx*TILE, range:60});
    }

    // moving platforms
    const movSpots = [
      {x:34, y:11, w:64, h:14, dx:1.2, range:110},
      {x:100, y:10, w:64, h:14, dx:-1.0, range:100},
      {x:160, y:11, w:64, h:14, dx:1.4, range:120},
    ];
    for(const m of movSpots){
      entities.push({type:E_PLATFORM, x:m.x*TILE, y:m.y*TILE, w:m.w, h:m.h, dx:m.dx, startX:m.x*TILE, range:m.range});
    }

    // flag at end
    const flagCol = cols - 6;
    const flagGr = groundRow[flagCol];
    entities.push({type:E_FLAG, x:flagCol*TILE, y:(flagGr-6)*TILE, w:14, h:6*TILE});
    entities.push({type:E_FLAG, x:(flagCol+1)*TILE-4, y:(flagGr-6)*TILE, w:26, h:10, flag:true});

    const spawnX = 2*TILE;
    const spawnY = (groundRow[2]-2)*TILE - 40;

    return {
      tileW:TILE, tileH:TILE, cols, rows,
      tiles, entities,
      widthPx: cols*TILE,
      heightPx: rows*TILE,
      flagX: flagCol*TILE,
      spawnX, spawnY,
      groundRow,
    };
  }

  function getTile(level, tx, ty){
    if(tx < 0 || tx >= level.cols || ty < 0 || ty >= level.rows) return null;
    return level.tiles.get(`${tx},${ty}`) || null;
  }

  function setTile(level, tx, ty, type){
    if(tx < 0 || tx >= level.cols || ty < 0 || ty >= level.rows) return;
    if(type === null) level.tiles.delete(`${tx},${ty}`);
    else level.tiles.set(`${tx},${ty}`, type);
  }

  // Return tiles overlapping a rect (pixel coords)
  function overlappingTiles(level, left, top, right, bottom){
    const out = [];
    const tx0 = Math.floor(left / TILE);
    const tx1 = Math.floor((right-1) / TILE);
    const ty0 = Math.floor(top / TILE);
    const ty1 = Math.floor((bottom-1) / TILE);
    for(let ty=ty0; ty<=ty1; ty++){
      for(let tx=tx0; tx<=tx1; tx++){
        const t = getTile(level, tx, ty);
        if(t) out.push({tx, ty, type:t, left:tx*TILE, top:ty*TILE, right:(tx+1)*TILE, bottom:(ty+1)*TILE});
      }
    }
    return out;
  }

  return {generate, getTile, setTile, overlappingTiles, TILE, T_GROUND, T_QUESTION, T_BRICK, T_COIN, T_PIPE, T_USED, E_GOOMBA, E_PLATFORM, E_FLAG};
})();
