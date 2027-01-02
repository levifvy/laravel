import './bootstrap';

import Alpine from 'alpinejs';

window.Alpine = Alpine;

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Same, with the punctuation as spaces: "Saint-Germain" has two words
const spaced = (text) => plain(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// How far a name is from the words of a search, from 0 when it is the same
const distance = (name, words) => {
    const key = spaced(name);
    const text = spaced(words.join(' '));
    if (key === text) return 0;
    if (key.startsWith(text)) return 1;
    if (` ${key}`.includes(` ${text}`)) return 2;

    // Word by word. One that is not in the name, only in the detail, counts more than all the others together
    return text.split(' ').reduce((sum, word, i, all) => sum + (` ${key}`.includes(` ${word}`) ? 0 : key.includes(word) ? 1 : all.length + 1), 3);
};

// Chooses among the teams listed once in the page. In the forms of the championships there is also a
// box with the names of new teams, some of them suggested
Alpine.data('teamPicker', ({ selected = [], names = '', replace = false, exclude = [], max = Infinity }) => {
    const options = JSON.parse(document.getElementById('team-options').textContent);
    const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
    const suggested = replace ? lines(names) : [];

    return {
        names,
        query: '',
        open: false,
        chosen: options.filter((team) => selected.includes(team.id)),
        get matches() {
            if (this.chosen.length >= max) return [];
            const words = plain(this.query).split(/\s+/).filter(Boolean);
            const taken = [...exclude, ...this.chosen.map((team) => team.id)];

            const found = options.filter((team) => !taken.includes(team.id) && words.every((word) => plain(`${team.name} ${team.detail}`).includes(word)));
            if (!words.length) return found.slice(0, 30);

            // Enter adds the first one, so the closest names go first: "Inter" before "Comercio Internacional"
            const ranked = [];
            found.forEach((team) => (ranked[distance(team.name, words)] ??= []).push(team));

            return ranked.flat().slice(0, 30);
        },
        get total() {
            return this.chosen.length + lines(this.names).length;
        },
        add(team) {
            this.chosen.push(team);
            this.query = '';
            // Each team that is chosen takes the place of one that was only a suggestion
            const list = lines(this.names);
            const last = list.findLastIndex((line) => suggested.includes(line));
            if (last >= 0) {
                list.splice(last, 1);
                this.names = list.join('\n');
            }
        },
        remove(team) {
            this.chosen = this.chosen.filter((other) => other.id !== team.id);
        },
    };
});

// Counts the time played since the page was loaded, unless the match is stopped
Alpine.data('matchClock', (seconds, running) => ({
    seconds,
    timer: null,
    get clock() {
        return [Math.floor(this.seconds / 3600), Math.floor(this.seconds / 60) % 60, this.seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
    },
    get minute() {
        return Math.floor(this.seconds / 60) + 1;
    },
    init() {
        if (running) {
            const from = Date.now() - seconds * 1000;
            this.timer = setInterval(() => (this.seconds = Math.floor((Date.now() - from) / 1000)), 1000);
        }
    },
    destroy() {
        clearInterval(this.timer);
    },
}));

// The screen for the public. It asks for the state of the match every two seconds, and shows for a while
// whatever wasn't there the last time
const ALERT_STYLES = { goal: 'board-alert-goal', penalty_goal: 'board-alert-goal', own_goal: 'board-alert-goal', yellow_card: 'board-alert-yellow', red_card: 'board-alert-red', staff_red_card: 'board-alert-red' };

Alpine.data('scoreboard', (state, url) => {
    // When the clock would have started without pauses. Kept out of Alpine, like the events already shown
    let from = Date.now() - state.seconds * 1000;
    let seen = new Map(state.events.map((event) => [event.id, event.annulled]));
    let queue = [];
    let idleTimer = null;
    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    return {
        state,
        now: Date.now(),
        alert: null,
        failures: 0,
        idle: false,
        fullscreen: false,
        teamNames: JSON.parse(document.getElementById('team-names').textContent),
        get clock() {
            if (this.state.seconds === null) return this.state.kickOff;
            const seconds = this.state.running ? Math.max(0, Math.floor((this.now - from) / 1000)) : this.state.seconds;

            return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
        },
        init() {
            setInterval(() => (this.now = Date.now()), 200);
            document.addEventListener('fullscreenchange', () => (this.fullscreen = !!document.fullscreenElement));
            // The browser lets the monitor sleep again each time the page is hidden
            document.addEventListener('visibilitychange', () => this.stayOn());
            this.stayOn();
            this.wake();
            this.follow();
        },
        async follow() {
            for (;;) {
                await pause(2000);
                try {
                    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
                    if (!response.ok) throw new Error(response.status);
                    this.receive(await response.json());
                    this.failures = 0;
                } catch {
                    this.failures++;
                }
            }
        },
        receive(state) {
            // Small differences are only the delay of the network, and would make the clock jump
            const start = Date.now() - state.seconds * 1000;
            if (!this.state.running || Math.abs(start - from) > 1500) from = start;

            const isNew = (event) => (seen.has(event.id) ? seen.get(event.id) !== event.annulled : !event.annulled);
            const fresh = state.events.filter(isNew);
            // What was deleted or annulled in the meantime isn't announced any more
            queue = queue.filter((old) => state.events.some((event) => event.id === old.id && event.annulled === old.annulled));
            seen = new Map(state.events.map((event) => [event.id, event.annulled]));
            this.now = Date.now();
            this.state = state;

            queue.push(...fresh);
            if (queue.length && !this.alert) this.announce();
        },
        async announce() {
            while (queue.length) {
                const event = queue.shift();
                const style = event.annulled ? 'board-alert-annulled' : (ALERT_STYLES[event.type] ?? 'board-alert-plain');
                this.alert = { ...event, style, key: `${event.id}-${event.annulled}` };
                // Shorter when there are more waiting, so that they don't arrive late
                await pause(queue.length ? 4000 : style === 'board-alert-goal' ? 10000 : 7000);
            }
            this.alert = null;
        },
        wake() {
            this.idle = false;
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => (this.idle = true), 3000);
        },
        enlarge() {
            document.documentElement.requestFullscreen?.().catch(() => {});
        },
        stayOn() {
            if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {});
        },
    };
});

// The championships of a new event can be added and removed before it's created
Alpine.data('championshipList', (count) => {
    let next = count;

    return {
        count,
        add() {
            this.$refs.list.insertAdjacentHTML('beforeend', this.$refs.blank.innerHTML.replaceAll('NEW', next++));
            this.count++;
            this.$nextTick(() => this.$refs.list.lastElementChild.querySelector('input').focus());
        },
        remove(button) {
            button.closest('fieldset').remove();
            this.count--;
        },
    };
});

Alpine.start();

// Forms with data-confirm ask for confirmation in the shared dialog before being sent
const dialog = document.getElementById('confirm-dialog');
let pendingForm = null;

document.addEventListener('submit', (event) => {
    const form = event.target;

    if (!dialog || !form.dataset.confirm || form === dialog.querySelector('form')) {
        return;
    }

    event.preventDefault();
    pendingForm = form;
    dialog.querySelector('[data-confirm-message]').textContent = form.dataset.confirm;
    const accept = dialog.querySelector('[data-confirm-accept]');
    accept.textContent = form.dataset.confirmLabel ?? dialog.dataset.delete;
    accept.classList.toggle('btn-danger', !form.dataset.confirmLabel);
    accept.classList.toggle('btn-primary', !!form.dataset.confirmLabel);
    dialog.showModal();
});

// Sent on the click itself: browsers may delay the dialog's close event while the page isn't being drawn
dialog?.querySelector('[data-confirm-accept]').addEventListener('click', () => {
    // submit() skips the submit event, so it doesn't ask again
    pendingForm?.submit();
    pendingForm = null;
});

// Adding to the match log or moving the clock loads the page again, so it warns before losing a result
// that is being written
document.querySelector('[data-result-form]')?.addEventListener('input', () => {
    document.querySelectorAll('[data-leaves-result]').forEach((form) => {
        form.dataset.confirm = dialog.dataset.lost;
        form.dataset.confirmLabel = dialog.dataset.continue;
    });
}, { once: true });

// While a match is being played, whoever has its page open sees what others write down
const match = document.querySelector('#match[data-follow]');
if (match) {
    const update = async () => {
        if (document.hidden || dialog?.open) return;
        const response = await fetch(location.pathname).catch(() => null);
        if (!response?.ok) return;
        const fresh = new DOMParser().parseFromString(await response.text(), 'text/html').getElementById('match');
        if (!fresh || fresh.dataset.version === match.dataset.version || dialog?.open) return;
        if (fresh.dataset.status !== match.dataset.status) {
            location.reload();
            return;
        }
        match.dataset.version = fresh.dataset.version;
        match.querySelectorAll('[data-live]').forEach((part) => part.replaceWith(fresh.querySelector(`[data-live="${part.dataset.live}"]`)));
    };
    setInterval(update, 10000);
}

// The saved theme is applied in the page head, before anything is drawn
document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
        const dark = document.documentElement.classList.toggle('dark');
        localStorage.setItem('theme', dark ? 'dark' : 'light');
    });
});

// Pictures are shrunk here before they are sent: phone photos are too big for the server, and drawing
// them again also leaves out the place where they were taken
const MAX_SIDE = 800;

async function shrink(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // WebP keeps the transparent background of the crests. Browsers that can't write it send a PNG
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));

    return new File([blob], blob.type === 'image/webp' ? 'image.webp' : 'image.png', { type: blob.type });
}

document.querySelectorAll('[data-image-field]').forEach((field) => {
    const input = field.querySelector('input[type=file]');
    const preview = field.querySelector('[data-image-preview]');
    const error = field.querySelector('[data-image-error]');
    const remove = field.querySelector('[name=remove_image]');
    const current = preview.getAttribute('src');

    const show = (url) => {
        preview.src = url ?? '';
        preview.classList.toggle('hidden', !url);
    };

    input.addEventListener('change', async () => {
        error.classList.add('hidden');
        const [file] = input.files;
        if (!file) {
            show(current);
            return;
        }

        // The form waits until the picture is ready
        const buttons = input.form.querySelectorAll('[type=submit]');
        buttons.forEach((button) => (button.disabled = true));
        try {
            const small = await shrink(file);
            const files = new DataTransfer();
            files.items.add(small);
            input.files = files.files;
            show(URL.createObjectURL(small));
            if (remove) remove.checked = false;
        } catch {
            input.value = '';
            show(current);
            error.textContent = error.dataset.message;
            error.classList.remove('hidden');
        } finally {
            buttons.forEach((button) => (button.disabled = false));
        }
    });
});
