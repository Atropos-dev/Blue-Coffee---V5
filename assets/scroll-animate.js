// scrolly.js — TOP -> BOTTOM wipe, outgoing on top, variable heights (children-driven)
// Runs only above 750px, disables + restores layout on 750px and below.

document.addEventListener("DOMContentLoaded", () => {
    const mediaQuery = window.matchMedia("(min-width: 751px)");

    let isInitialized = false;

    // Keep references for cleanup
    let all = [];
    let panels = [];
    let n = 0;

    let wrap = null;
    let sticky = null;
    let originalParent = null;
    let originalNextSibling = null;

    let seg = [];
    let cum = [0];
    let totalPx = 0;

    let targetPx = 0;
    let smoothPx = 0;
    const ease = 0.10;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function setClipTopDown(el, pct) {
        const p = pct.toFixed(4) + "%";
        const poly = `polygon(0 0, 100% 0, 100% ${p}, 0 ${p})`;
        el.style.clipPath = poly;
        el.style.webkitClipPath = poly;
    }

    function measureHeights() {
        const vh = window.innerHeight;
        return panels.map((sec) => {
            const h = sec.scrollHeight || sec.offsetHeight || vh;
            return Math.max(h, vh);
        });
    }

    function rebuildSegments() {
        const heights = measureHeights();
        seg = [];
        cum = [0];
        totalPx = 0;

        for (let i = 0; i < n - 1; i++) {
            const len = heights[i];
            seg.push(len);
            totalPx += len;
            cum.push(totalPx);
        }

        if (wrap) wrap.style.height = `${totalPx + window.innerHeight}px`;
    }

    function getStepFromScrollPx(px) {
        const x = clamp(px, 0, totalPx);

        let i = 0;
        while (i < seg.length - 1 && x >= cum[i + 1]) i++;

        const start = cum[i];
        const len = seg[i] || 1;
        const frac = clamp((x - start) / len, 0, 1);
        return { i, frac };
    }

    function computeTargetPx() {
        if (!wrap) return 0;
        const r = wrap.getBoundingClientRect();
        return clamp(-r.top, 0, totalPx);
    }

    function renderFromPx(px) {
        const { i, frac } = getStepFromScrollPx(px);

        for (let k = 0; k < n; k++) {
            setClipTopDown(panels[k], 100);
            panels[k].style.pointerEvents = "none";
            panels[k].style.zIndex = "1";
        }

        const current = panels[i];
        const next = panels[i + 1];

        if (next) next.style.zIndex = "2";
        if (current) current.style.zIndex = "3";

        if (current) {
            setClipTopDown(current, (1 - frac) * 100);
            current.style.pointerEvents = "auto";
        }

        if (next) {
            setClipTopDown(next, 100);
            next.style.pointerEvents = "auto";
        }
    }

    function onScroll() {
        targetPx = computeTargetPx();
    }

    function onResize() {
        rebuildSegments();
        targetPx = computeTargetPx();
    }

    function tick() {
        if (!isInitialized) return;

        smoothPx += (targetPx - smoothPx) * ease;
        if (Math.abs(targetPx - smoothPx) < 0.01) smoothPx = targetPx;

        renderFromPx(smoothPx);
        requestAnimationFrame(tick);
    }

    function enableScrolly() {
        if (isInitialized) return;

        all = Array.from(document.querySelectorAll(".section-scroll"));
        panels = all.slice(0, 6);
        n = panels.length;
        if (n < 2) return;

        // Build wrapper + sticky container
        wrap = document.createElement("div");
        wrap.className = "scrolly-wrap";

        sticky = document.createElement("div");
        sticky.className = "scrolly-sticky";

        originalParent = panels[0].parentNode;
        originalNextSibling = panels[0].nextSibling;

        originalParent.insertBefore(wrap, panels[0]);
        wrap.appendChild(sticky);

        panels.forEach((sec) => {
            sec.classList.add("scrolly-panel");
            sticky.appendChild(sec);
        });

        rebuildSegments();
        targetPx = computeTargetPx();
        smoothPx = targetPx;

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onResize);

        isInitialized = true;
        requestAnimationFrame(tick);
    }

    function disableScrolly() {
        if (!isInitialized) return;

        // Remove listeners
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);

        // Reset panel styles + move panels back to original DOM position
        panels.forEach((sec) => {
            sec.classList.remove("scrolly-panel");
            sec.style.clipPath = "";
            sec.style.webkitClipPath = "";
            sec.style.pointerEvents = "";
            sec.style.zIndex = "";
            originalParent.insertBefore(sec, originalNextSibling);
        });

        // Remove wrapper
        if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);

        // Clear refs
        wrap = null;
        sticky = null;
        originalParent = null;
        originalNextSibling = null;

        isInitialized = false;
    }

    function handleBreakpoint(e) {
        if (e.matches) enableScrolly(); // > 750px
        else disableScrolly(); // <= 750px
    }

    // init
    handleBreakpoint(mediaQuery);

    // watch changes
    if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", handleBreakpoint);
    } else {
        // Safari fallback
        mediaQuery.addListener(handleBreakpoint);
    }
});