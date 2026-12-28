const openButton = document.querySelector('#openLetter');
const opening = document.querySelector('#opening');
const letterExperience = document.querySelector('#letterExperience');
const secretButton = document.querySelector('#secretButton');
const secretMessage = document.querySelector('#secretMessage');
const musicToggle = document.querySelector('#musicToggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const secretText = 'Si pudiera volver al momento en que todavía no te conocía, no cambiaría nada, porque cualquier camino que me haya traído hasta ti ya tiene algo bonito que agradecerle.';

function createSparkles() {
    const container = document.querySelector('.opening-sparkles');

    for (let index = 0; index < 18; index += 1) {
        const sparkle = document.createElement('span');
        sparkle.className = 'sparkle';
        sparkle.style.left = `${8 + Math.random() * 84}%`;
        sparkle.style.top = `${8 + Math.random() * 82}%`;
        sparkle.style.setProperty('--duration', `${4 + Math.random() * 4}s`);
        sparkle.style.setProperty('--delay', `${Math.random() * -5}s`);
        container.appendChild(sparkle);
    }
}

openButton.addEventListener('click', () => {
    const envelope = opening.querySelector('.envelope');

    envelope.classList.add('is-opening');
    openButton.disabled = true;
    openButton.setAttribute('aria-label', 'Carta abierta');

    window.setTimeout(() => {
        opening.classList.add('is-leaving');
        letterExperience.classList.add('is-visible');
        letterExperience.setAttribute('aria-hidden', 'false');

        window.setTimeout(() => {
            opening.hidden = true;
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, reducedMotion ? 20 : 900);
    }, reducedMotion ? 20 : 1050);
});

secretButton.addEventListener('click', () => {
    const isOpen = secretButton.getAttribute('aria-expanded') === 'true';

    if (isOpen) {
        secretButton.setAttribute('aria-expanded', 'false');
        secretMessage.classList.remove('is-revealed');
        secretMessage.querySelector('p').textContent = secretText;
        return;
    }

    secretButton.setAttribute('aria-expanded', 'true');
    secretMessage.classList.add('is-revealed');

    if (reducedMotion) {
        secretMessage.querySelector('p').textContent = secretText;
        return;
    }

    const paragraph = secretMessage.querySelector('p');
    paragraph.textContent = '';
    let characterIndex = 0;

    const typeNextCharacter = () => {
        if (!secretMessage.classList.contains('is-revealed')) return;

        paragraph.textContent += secretText.charAt(characterIndex);
        characterIndex += 1;

        if (characterIndex < secretText.length) {
            window.setTimeout(typeNextCharacter, 24);
        }
    };

    window.setTimeout(typeNextCharacter, 320);
});

function createFloatingHeart() {
    if (reducedMotion) return;

    const heart = document.createElement('span');
    heart.className = 'floating-heart';
    heart.textContent = Math.random() > 0.35 ? '♥' : '♡';
    heart.style.setProperty('--x', `${Math.random() * 100}%`);
    heart.style.setProperty('--size', `${12 + Math.random() * 14}px`);
    heart.style.setProperty('--duration', `${8 + Math.random() * 7}s`);
    heart.style.setProperty('--drift', `${-45 + Math.random() * 90}px`);
    document.body.appendChild(heart);

    window.setTimeout(() => heart.remove(), 15000);
}

function createTouchHeart(clientX, clientY) {
    if (reducedMotion) return;

    const heart = document.createElement('span');
    heart.className = 'touch-heart';
    heart.textContent = '♥';
    heart.style.left = `${clientX}px`;
    heart.style.top = `${clientY}px`;
    heart.style.fontSize = `${18 + Math.random() * 12}px`;
    document.body.appendChild(heart);
    window.setTimeout(() => heart.remove(), 850);
}

document.addEventListener('pointerdown', (event) => {
    createTouchHeart(event.clientX, event.clientY);
});

const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const cards = [...document.querySelectorAll('.reason-card')];
        const index = cards.indexOf(entry.target);
        window.setTimeout(() => entry.target.classList.add('is-visible'), index * 90);
        cardObserver.unobserve(entry.target);
    });
}, { threshold: 0.25 });

document.querySelectorAll('.reason-card').forEach((card) => cardObserver.observe(card));

const bouquetScene = document.querySelector('.bouquet-scene');
const bouquetObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        bouquetScene.classList.add('is-blooming');
        bouquetObserver.unobserve(entry.target);
    });
}, { threshold: 0.42 });

if (bouquetScene) bouquetObserver.observe(bouquetScene);

const ambientAudio = new Audio('Yiruma%20-%20River%20Flows%20in%20You.mp3');
ambientAudio.loop = true;
ambientAudio.volume = 0.35;
ambientAudio.preload = 'auto';
let isMusicPlaying = false;

async function startAmbientMusic() {
    try {
        await ambientAudio.play();
        return true;
    } catch (error) {
        return false;
    }
}

function stopAmbientMusic() {
    ambientAudio.pause();
}

musicToggle.addEventListener('click', async () => {
    if (!isMusicPlaying) {
        const started = await startAmbientMusic();

        if (!started) {
            musicToggle.classList.remove('is-playing');
            musicToggle.setAttribute('aria-pressed', 'false');
            musicToggle.setAttribute('aria-label', 'No se pudo reproducir Yiruma - River Flows in You');
            return;
        }

        isMusicPlaying = true;
        musicToggle.classList.add('is-playing');
        musicToggle.setAttribute('aria-pressed', 'true');
        musicToggle.setAttribute('aria-label', 'Desactivar Yiruma - River Flows in You');
        musicToggle.querySelector('.music-label').textContent = 'Sonando';
    } else {
        isMusicPlaying = false;
        stopAmbientMusic();
        musicToggle.classList.remove('is-playing');
        musicToggle.setAttribute('aria-pressed', 'false');
        musicToggle.setAttribute('aria-label', 'Activar Yiruma - River Flows in You');
        musicToggle.querySelector('.music-label').textContent = 'Toca ♪ para escuchar';
    }
});

let heartTimer = null;

function beginHeartField() {
    if (reducedMotion) return;
    createFloatingHeart();
    heartTimer = window.setInterval(createFloatingHeart, 2600);
}

window.addEventListener('load', () => {
    createSparkles();
    beginHeartField();
});

window.addEventListener('pagehide', () => {
    if (heartTimer) window.clearInterval(heartTimer);
    if (isMusicPlaying) stopAmbientMusic();
});
