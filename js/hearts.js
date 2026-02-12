const fireworksLayer = document.querySelector('.fireworks');
const groundLayer = document.querySelector('.ground-hearts');

const MAX_STACKED_HEARTS = 150;         // much smaller pile
const MAX_PER_SECOND = 15;             // very sparse stacking
const EXPLOSION_COUNT = 20;           // fewer hearts per burst

const GRAVITY = 850;
const RESTITUTION = 0.28;             // realistic bounce
const FRICTION = 0.96;

let fallingHearts = [];
let stackedHearts = [];
let physicsTime = 0;
let stackCounter = 0;
let lastStackTime = 0;

const HEART_RADIUS = 6;

function createHeart(className = '') {
  const heart = document.createElement('div');
  heart.className = `heart ${className}`.trim();
  return heart;
}

function launchFirework() {
  const rocket = createHeart('heart-rocket');
  const x = 12 + Math.random() * 76;
  
  rocket.style.left = `${x}vw`;
  rocket.style.bottom = '0';
  fireworksLayer.appendChild(rocket);

  rocket.addEventListener('animationend', () => {
    rocket.remove();
    explode(x);
  }, { once: true });
}

function explode(xPercent) {
  const centerX = (xPercent / 100) * window.innerWidth;
  const centerY = window.innerHeight * 0.28;

  for (let i = 0; i < EXPLOSION_COUNT; i++) {
    const heart = createHeart('heart-mini');
    fireworksLayer.appendChild(heart);

    const angle = (i / EXPLOSION_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const speed = 180 + Math.random() * 160;
    
    fallingHearts.push({
      el: heart,
      x: centerX,
      y: centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * -1.2,
      angle: Math.random() * Math.PI * 2,
      angularVel: (Math.random() - 0.5) * 8,
      radius: HEART_RADIUS,
      bounces: 0
    });
  }
}

function resolveCollision(h1, h2) {
  const dx = h2.x - h1.x;
  const dy = h2.y - h1.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance < h1.radius + h2.radius) {
    const overlap = (h1.radius + h2.radius - distance) / 2;
    
    // separate them
    const nx = dx / distance;
    const ny = dy / distance;
    h1.x -= nx * overlap;
    h1.y -= ny * overlap;
    h2.x += nx * overlap;
    h2.y += ny * overlap;
    
    // collision response
    const rvx = h2.vx - h1.vx;
    const rvy = h2.vy - h1.vy;
    const rvDotN = rvx * nx + rvy * ny;
    
    if (rvDotN > 0) return;
    
    const impulse = 2 * rvDotN / 2;
    h1.vx += impulse * nx * RESTITUTION;
    h1.vy += impulse * ny * RESTITUTION;
    h2.vx -= impulse * nx * RESTITUTION;
    h2.vy -= impulse * ny * RESTITUTION;
    
    h1.angularVel += (Math.random() - 0.5) * 2;
    h2.angularVel += (Math.random() - 0.5) * 2;
  }
}

function physicsLoop(currentTime) {
  const dt = Math.min((currentTime - physicsTime) / 1000, 0.016);
  physicsTime = currentTime;

  const groundRect = groundLayer.getBoundingClientRect();
  const groundY = groundRect.top + 8;

  // Update falling hearts
  for (let i = fallingHearts.length - 1; i >= 0; i--) {
    const heart = fallingHearts[i];
    
    // Physics
    heart.vy += GRAVITY * dt;
    heart.x += heart.vx * dt;
    heart.y += heart.vy * dt;
    heart.angle += heart.angularVel * dt;
    
    heart.vx *= FRICTION;
    heart.vy *= 0.995;
    heart.angularVel *= 0.98;

    // Screen bounds
    if (heart.x < heart.radius) {
      heart.x = heart.radius;
      heart.vx *= -0.4;
    }
    if (heart.x > window.innerWidth - heart.radius) {
      heart.x = window.innerWidth - heart.radius;
      heart.vx *= -0.4;
    }

    // Ground collision
    if (heart.y >= groundY - heart.radius) {
      heart.y = groundY - heart.radius;
      heart.bounces++;
      
      if (heart.bounces <= 3 && Math.abs(heart.vy) > 80) {
        // Bounce (heart shape physics)
        heart.vy *= -RESTITUTION;
        heart.vx *= 0.85;
        heart.angularVel *= 0.75;
        
        // Heart shape tumbling
        heart.angle += Math.PI / 4 * (Math.random() > 0.5 ? 1 : -1);
      } else {
        // Settle naturally (real heart physics)
        heart.vx *= 0.9;
        heart.vy = 0;
        heart.angularVel *= 0.8;
        
        if (Math.abs(heart.vx) < 20 && Math.abs(heart.angularVel) < 0.5) {
          tryStackHeart(heart, groundRect);
          fallingHearts.splice(i, 1);
        }
      }
    }

    // Update DOM
    heart.el.style.left = heart.x + 'px';
    heart.el.style.top = heart.y + 'px';
    heart.el.style.transform = `translate(-50%, -50%) rotate(${heart.angle}rad)`;
  }

  // Heart-to-heart collisions (no overlapping)
  for (let i = 0; i < fallingHearts.length; i++) {
    for (let j = i + 1; j < fallingHearts.length; j++) {
      resolveCollision(fallingHearts[i], fallingHearts[j]);
    }
  }

  requestAnimationFrame(physicsLoop);
}

function tryStackHeart(heart, groundRect) {
  if (stackCounter >= MAX_PER_SECOND) return;
  
  if (stackedHearts.length >= MAX_STACKED_HEARTS) {
    stackedHearts[0].el.remove();
    stackedHearts.shift();
  }

  const stackedEl = createHeart('heart-mini');
  
  const localX = heart.x - groundRect.left;
  const localY = heart.y - groundRect.top;
  
  stackedEl.style.left = localX + 'px';
  stackedEl.style.top = localY + 'px';
  stackedEl.style.transform = `translate(-50%, -50%) rotate(${heart.angle}rad)`;
  
  groundLayer.appendChild(stackedEl);
  heart.el.remove();
  
  stackedHearts.push({ el: stackedEl, x: localX, y: localY });
  stackCounter++;
  
  setTimeout(() => stackCounter--, 1000);
}

// Initialize
requestAnimationFrame(physicsLoop);
setInterval(launchFirework, 1600);

for (let i = 0; i < 2; i++) {
  setTimeout(() => launchFirework(), i * 400);
}
