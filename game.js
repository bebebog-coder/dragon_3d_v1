// Dragon-style 2D prototype (mobile-first)
// Canvas setup
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resize(){ canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resize);
resize();

// Simple player object (circle for now, feels like 손오공)
const player = { x: canvas.width/2, y: canvas.height*0.65, r: 28, vx:0, vy:0, speed:3, flying:false };
let genki = 0;

// Enemy
let enemy = { x: canvas.width*0.2, y: canvas.height*0.65, r:36, hp:100, dir:1, alive:true };

// Controls (virtual joystick)
const joystickBase = document.getElementById('joystickBase');
const joystickKnob = document.getElementById('joystickKnob');
let joyTouchId = null, joyStart = null, joyPos = {x:0,y:0}, joyDelta = {x:0,y:0};

joystickBase.addEventListener('touchstart', e=>{
  e.preventDefault();
  const t = e.changedTouches[0]; joyTouchId = t.identifier;
  joyStart = { x:t.clientX, y:t.clientY };
}, {passive:false});
joystickBase.addEventListener('touchmove', e=>{
  e.preventDefault();
  for(const t of e.changedTouches){ if(t.identifier===joyTouchId){ joyPos = {x:t.clientX, y:t.clientY}; break; } }
  if(!joyStart) return;
  joyDelta.x = (joyPos.x - joyStart.x); joyDelta.y = (joyPos.y - joyStart.y);
  // limit knob to base radius (~50px)
  const max = 48;
  let dx = Math.max(-max, Math.min(max, joyDelta.x));
  let dy = Math.max(-max, Math.min(max, joyDelta.y));
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}, {passive:false});
joystickBase.addEventListener('touchend', e=>{
  for(const t of e.changedTouches){ if(t.identifier===joyTouchId){ joyTouchId=null; joyStart=null; joyDelta={x:0,y:0}; joystickKnob.style.transform='translate(0,0)'; } }
}, {passive:false});

// Buttons
const btnJump = document.getElementById('btnJump');
const btnAttack = document.getElementById('btnAttack');
const genkiSpan = document.getElementById('genki');
btnJump.addEventListener('touchstart', e=>{ e.preventDefault(); player.flying = !player.flying; if(player.flying) player.vy = -6; }, {passive:false});
btnAttack.addEventListener('touchstart', e=>{ e.preventDefault(); fireEnergy(); }, {passive:false});

// Keyboard support for desktop testing
window.addEventListener('keydown', e=>{
  if(e.key===' '){ player.flying = !player.flying; if(player.flying) player.vy = -6; }
  if(e.key==='k') fireEnergy();
});

// Projectiles
let projectiles = [];

function fireEnergy(){
  // create projectile in front of player
  projectiles.push({ x:player.x + 40, y:player.y, vx:10, vy:0, life:80, power:10 });
  genki = Math.min(3, genki + 1);
  const genkiSpanEl = document.getElementById('genki');
  if(genkiSpanEl) genkiSpanEl.textContent = genki;
}

// Update loop
function update(dt){
  // joystick to movement (dx is horizontal, dy vertical used for flight control)
  const max = 48;
  let nx = (joyDelta.x || 0)/max; // -1..1
  // horizontal movement
  player.vx += nx * 0.6;
  // apply friction
  player.vx *= 0.85;
  // apply gravity if not flying
  if(!player.flying){
    player.vy += 0.6;
  } else {
    // while flying, slight upward thrust control via joystick vertical
    let up = -(joyDelta.y || 0)/max; // up positive if knob dragged up
    player.vy += (up*0.3) - 0.05; // control feel
  }
  // position update
  player.x += player.vx;
  player.y += player.vy;
  // clamp to screen
  const groundY = canvas.height*0.75;
  if(player.y > groundY){ player.y = groundY; player.vy = 0; player.flying=false; }
  if(player.x < 30) player.x = 30;
  if(player.x > canvas.width-30) player.x = canvas.width-30;
  // enemy simple patrol
  if(enemy.alive){
    enemy.x += 1.2 * enemy.dir;
    if(enemy.x < 80) enemy.dir = 1;
    if(enemy.x > canvas.width-80) enemy.dir = -1;
  }
  // projectiles update & collisions
  for(let i=projectiles.length-1;i>=0;i--){
    const p = projectiles[i];
    p.x += p.vx; p.y += p.vy; p.life--;
    // collision with enemy
    if(enemy.alive && Math.hypot(p.x-enemy.x,p.y-enemy.y) < enemy.r + 8){
      enemy.hp -= p.power;
      projectiles.splice(i,1);
      if(enemy.hp <= 0){ enemy.alive = false; setTimeout(()=>{ spawnEnemy(); }, 2000); }
      continue;
    }
    if(p.life<=0) projectiles.splice(i,1);
  }
}

// Draw loop
function drawBackground(){
  // simple skyline reminiscent of Seoul/Gyeonggi with rectangles
  const h = canvas.height;
  ctx.fillStyle = '#87ceeb';
  ctx.fillRect(0,0,canvas.width,h);
  // distant mountains/river silhouette
  ctx.fillStyle = '#cfe7ff';
  ctx.fillRect(0,h*0.6,canvas.width,h*0.4);
  // buildings
  ctx.fillStyle = '#2b2b2b';
  const baseY = h*0.72;
  for(let i=0;i<12;i++){
    const bw = 30 + (i%3)*10;
    const x = i*(canvas.width/12) + 10;
    const bh = 40 + (i%5)*40;
    ctx.fillRect(x, baseY - bh, bw, bh);
  }
  // Han river-like stripe
  ctx.fillStyle = '#4aa3ff';
  ctx.fillRect(0, h*0.78, canvas.width, 26);
}

function draw(){
  // clear
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawBackground();
  // draw enemy
  if(enemy.alive){
    ctx.beginPath();
    ctx.fillStyle = '#663399';
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI*2);
    ctx.fill();
    // hp bar
    ctx.fillStyle = 'red';
    ctx.fillRect(enemy.x - 30, enemy.y - enemy.r - 14, 60 * Math.max(0, enemy.hp)/100, 6);
    ctx.strokeStyle = 'black'; ctx.strokeRect(enemy.x - 30, enemy.y - enemy.r - 14, 60, 6);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillText('보스 재생성 중...', canvas.width/2 - 60, canvas.height*0.2);
  }
  // draw player (simple sprite circle with eyes)
  ctx.save();
  ctx.beginPath();
  ctx.fillStyle = 'orange';
  ctx.arc(player.x, player.y, player.r, 0, Math.PI*2);
  ctx.fill();
  // eyes
  ctx.fillStyle = 'black';
  ctx.fillRect(player.x - 10, player.y - 6, 6, 6);
  ctx.fillRect(player.x + 4, player.y - 6, 6, 6);
  ctx.restore();
  // draw projectiles
  for(const p of projectiles){
    ctx.beginPath();
    ctx.fillStyle = '#00ccff';
    ctx.arc(p.x, p.y, 8, 0, Math.PI*2);
    ctx.fill();
  }
  // ground indicator
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, canvas.height*0.85, canvas.width, canvas.height*0.15);
}

function spawnEnemy(){
  enemy = { x: 120 + Math.random()*(canvas.width-240), y: canvas.height*0.65, r:36, hp:100, dir: Math.random()>0.5?1:-1, alive:true };
}

// main loop
let last=0;
function loop(t){
  const dt = (t - last) / 16.666; last = t;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// touch fallback for attack on canvas tap as well
canvas.addEventListener('touchstart', e=>{
  const t = e.touches[0];
  // if tap on right half, attack; left half handled by joystick
  if(t.clientX > window.innerWidth*0.5){ fireEnergy(); }
});

// expose genki usage (press g for now to test)
window.addEventListener('keydown', e=>{
  if(e.key==='g' && genki>=3){
    // big kamehameha: remove enemy
    enemy.alive = false;
    genki = 0; 
    const genkiSpanEl = document.getElementById('genki');
    if(genkiSpanEl) genkiSpanEl.textContent = genki;
  }
});
