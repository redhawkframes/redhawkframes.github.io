// =================================
// REDHAWKFRAMES SCRIPT
// =================================

const header = document.getElementById("siteHeader");
const hero = document.querySelector(".hero");
const progressBar = document.getElementById("scrollProgress");
const backToTop = document.getElementById("backToTop");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktopQuery = window.matchMedia("(min-width: 769px)");

document.getElementById("year").textContent = new Date().getFullYear();


// ---------- Scroll effects (progress bar, header, parallax, back to top) ----------
let ticking = false;

function updateOnScroll() {
    const scrollTop = window.scrollY;
    const scrollHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;

    progressBar.style.width = (scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0) + "%";
    header.classList.toggle("scrolled", scrollTop > 40);
    backToTop.classList.toggle("show", scrollTop > 400);

    // Hero photo moves slower than the page (desktop only)
    if (!reducedMotion && desktopQuery.matches) {
        hero.style.setProperty("--py", Math.min(scrollTop * 0.25, 200) + "px");
    } else {
        hero.style.setProperty("--py", "0px");
    }

    ticking = false;
}

window.addEventListener("scroll", () => {
    if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
    }
});

updateOnScroll();

backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});


// ---------- Scroll reveal ----------
const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));

function visibleItems() {
    return galleryItems.filter((item) => !item.classList.contains("hide"));
}

const revealObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            const el = entry.target;

            // Photos appear one after another along each row
            if (el.classList.contains("gallery-item") && desktopQuery.matches) {
                const column = visibleItems().indexOf(el) % 3;
                el.style.setProperty("--d", column * 110 + "ms");
            }

            el.classList.add("in");
            revealObserver.unobserve(el);
        });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));


// ---------- Active menu link while scrolling ----------
const navLinks = document.querySelectorAll(".nav-links a");
const spySections = document.querySelectorAll("#home, #portfolio, #services, #about");

const spyObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => {
                link.classList.toggle(
                    "active",
                    link.getAttribute("href") === "#" + entry.target.id
                );
            });
        });
    },
    { rootMargin: "-45% 0px -50% 0px" }
);

spySections.forEach((section) => spyObserver.observe(section));


// ---------- Gallery filter ----------
const filterButtons = document.querySelectorAll(".filter-btn");
let filterTimers = [];

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const filter = button.dataset.filter;

        filterButtons.forEach((btn) => btn.classList.remove("active"));
        button.classList.add("active");

        filterTimers.forEach(clearTimeout);
        filterTimers = [];

        let shown = 0;

        galleryItems.forEach((item) => {
            revealObserver.unobserve(item);

            if (filter === "all" || item.dataset.category === filter) {
                item.classList.remove("hide");
                item.classList.remove("in");
                item.style.setProperty("--d", "0ms");
                void item.offsetWidth; // restart the animation

                filterTimers.push(
                    setTimeout(() => item.classList.add("in"), 60 + shown * 70)
                );
                shown++;
            } else {
                item.classList.add("hide");
            }
        });
    });
});


// ---------- Full-screen photo viewer (lightbox) ----------
const lightbox = document.getElementById("lightbox");
const lbImage = document.getElementById("lbImage");
const lbCount = document.getElementById("lbCount");
let current = 0;
let lastFocus = null;

function showPhoto(index) {
    const list = visibleItems();
    current = (index + list.length) % list.length;

    const img = list[current].querySelector("img");
    lbImage.src = img.src;
    lbImage.alt = img.alt;
    lbCount.textContent = (current + 1) + " of " + list.length;

    // Replay the fade-in each time the photo changes
    lbImage.style.animation = "none";
    void lbImage.offsetWidth;
    lbImage.style.animation = "";
}

function openLightbox(item) {
    lastFocus = document.activeElement;
    showPhoto(visibleItems().indexOf(item));
    lightbox.hidden = false;
    document.body.classList.add("lb-open");
    lightbox.querySelector(".lb-close").focus();
}

function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove("lb-open");
    lbImage.src = "";
    if (lastFocus) lastFocus.focus();
}

galleryItems.forEach((item) => {
    item.setAttribute("tabindex", "0");
    item.setAttribute("role", "button");
    item.addEventListener("click", () => openLightbox(item));
    item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openLightbox(item);
        }
    });
});

lightbox.querySelector(".lb-close").addEventListener("click", closeLightbox);
lightbox.querySelector(".lb-prev").addEventListener("click", () => showPhoto(current - 1));
lightbox.querySelector(".lb-next").addEventListener("click", () => showPhoto(current + 1));

lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showPhoto(current - 1);
    if (e.key === "ArrowRight") showPhoto(current + 1);
});

// Swipe left or right on touch screens
let startX = null;

lightbox.addEventListener("touchstart", (e) => {
    startX = e.touches[0].clientX;
}, { passive: true });

lightbox.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1));
    startX = null;
});