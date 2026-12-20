'use client';

import { useEffect } from 'react';
import type { UnlockStatus } from '@/lib/christmas-unlock';

interface Props {
  initialUnlockStatus: UnlockStatus;
}

const MAX_WISH_LENGTH = 500;

export default function ChristmasCardBehavior({ initialUnlockStatus }: Props) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 11. Pause nonessential animations when tab is inactive
    const handleVisibilityChange = () => {
      if (document.hidden) {
        document.body.classList.add('tab-paused');
      } else {
        document.body.classList.remove('tab-paused');
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 1. Server-Validated Countdown & Unlock Check (December 25, 2026 00:00 IST)
    let currentUnlockStatus: UnlockStatus = { ...initialUnlockStatus };
    let serverOffsetMs = initialUnlockStatus.serverNowMs - Date.now();
    let unlockRefreshInFlight = false;

    const targetDate = currentUnlockStatus.unlockAtMs;
    const daysEl = document.getElementById('cd-days');
    const hoursEl = document.getElementById('cd-hours');
    const minsEl = document.getElementById('cd-mins');
    const secsEl = document.getElementById('cd-secs');
    const countdownGrid = document.getElementById('countdown-grid');
    const christmasAnnouncement = document.getElementById('christmas-announcement');
    const countdownCaption = document.getElementById('countdown-caption');
    const btnOpenCard = document.getElementById('btn-open-card');
    const btnOpenCardLabel = document.getElementById('btn-open-card-label');
    let unlockedAnnounced = false;

    function pad(num: number) {
      return num < 10 ? '0' + num : String(num);
    }

    function isChristmasUnlocked() {
      return currentUnlockStatus.unlocked === true;
    }

    async function refreshUnlockStatusFromServer() {
      if (unlockRefreshInFlight) return currentUnlockStatus.unlocked;
      unlockRefreshInFlight = true;
      try {
        const res = await fetch('/api/unlock-status', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as UnlockStatus;
          currentUnlockStatus = data;
          serverOffsetMs = data.serverNowMs - Date.now();
          updateButtonState();
        }
      } catch {
        // Keep current server-validated state if network fails
      } finally {
        unlockRefreshInFlight = false;
      }
      return currentUnlockStatus.unlocked;
    }

    // 3. Confetti Burst on Card Reveal
    const confettiLayer = document.getElementById('confetti-layer');
    function triggerConfetti() {
      if (!confettiLayer || prefersReduced) return;
      confettiLayer.innerHTML = '';
      const colors = ['#C92020', '#1B7A34', '#FFD43B', '#1565C0', '#FFD6E0'];
      for (let j = 0; j < 42; j++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 96 + 2 + '%';
        piece.style.width = 8 + Math.floor(Math.random() * 8) + 'px';
        piece.style.height = 8 + Math.floor(Math.random() * 8) + 'px';
        piece.style.backgroundColor = colors[j % colors.length];
        piece.style.border = '2px solid #26211D';
        piece.style.borderRadius = j % 3 === 0 ? '9999px' : '3px';
        piece.style.animationDelay = Math.random() * 0.45 + 's';
        piece.style.animationDuration = 1.8 + Math.random() * 1.1 + 's';
        confettiLayer.appendChild(piece);
      }
      setTimeout(() => {
        if (confettiLayer) confettiLayer.innerHTML = '';
      }, 3200);
    }

    // 2. Santa's Periodic Visits (every 20–30 seconds)
    const santaFlyLayer = document.getElementById('santa-fly-layer');
    const santaSleighRig = document.getElementById('santa-sleigh-rig');
    const santaSpeechText = document.getElementById('santa-speech-text');
    const santaMessages = [
      'HO HO HO! STILL WAITING?',
      'CHRISTMAS IS NOT HERE YET!',
      'STOP TRYING TO OPEN THE PRESENT. 😭',
      "I'M WATCHING THIS DELIVERY.",
    ];
    let santaMsgIdx = 0;
    let santaTimer: ReturnType<typeof setTimeout> | null = null;

    function launchSantaFlyby(customMessage?: string) {
      if (!santaFlyLayer || !santaSleighRig || prefersReduced || document.hidden) return;
      if (santaSpeechText) {
        santaSpeechText.textContent =
          customMessage || santaMessages[santaMsgIdx % santaMessages.length];
        if (!customMessage) santaMsgIdx++;
      }
      santaFlyLayer.classList.remove('hidden');
      santaSleighRig.classList.remove('santa-fly-active');
      void santaSleighRig.offsetWidth;
      santaSleighRig.classList.add('santa-fly-active');
      setTimeout(() => {
        if (santaFlyLayer) santaFlyLayer.classList.add('hidden');
      }, 8800);
    }

    function scheduleNextSanta() {
      const delay = 20000 + Math.floor(Math.random() * 10000);
      santaTimer = setTimeout(() => {
        if (!document.hidden) {
          launchSantaFlyby();
        }
        scheduleNextSanta();
      }, delay);
    }

    if (!prefersReduced) {
      scheduleNextSanta();
    }

    function updateButtonState() {
      if (!btnOpenCard || !btnOpenCardLabel) return;
      if (isChristmasUnlocked()) {
        btnOpenCardLabel.textContent = "IT'S CHRISTMAS! OPEN YOUR CARD 🎄";
        btnOpenCard.classList.remove('bg-primary', 'text-on-primary');
        btnOpenCard.classList.add('bg-secondary', 'text-on-secondary');
        if (countdownGrid) {
          countdownGrid.classList.add('hidden');
          countdownGrid.classList.remove('grid');
        }
        if (countdownCaption) {
          countdownCaption.classList.add('hidden');
          countdownCaption.classList.remove('flex');
        }
        if (christmasAnnouncement) {
          christmasAnnouncement.classList.remove('hidden');
          christmasAnnouncement.classList.add('flex');
        }
        if (!unlockedAnnounced) {
          unlockedAnnounced = true;
          setTimeout(() => {
            triggerConfetti();
            launchSantaFlyby('DELIVERY COMPLETE! 🎅');
          }, 350);
        }
      } else {
        btnOpenCardLabel.textContent = 'OPEN THE CARD 🎁';
        btnOpenCard.classList.remove('bg-secondary', 'text-on-secondary');
        btnOpenCard.classList.add('bg-primary', 'text-on-primary');
        if (countdownGrid) {
          countdownGrid.classList.remove('hidden');
          countdownGrid.classList.add('grid');
        }
        if (countdownCaption) {
          countdownCaption.classList.remove('hidden');
          countdownCaption.classList.add('flex');
        }
        if (christmasAnnouncement) {
          christmasAnnouncement.classList.add('hidden');
          christmasAnnouncement.classList.remove('flex');
        }
      }
    }

    function updateCountdown() {
      // Use server-synced clock rather than trusting the browser's local clock
      const serverNow = Date.now() + serverOffsetMs;
      const diff = Math.max(0, targetDate - serverNow);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      if (daysEl) daysEl.textContent = pad(days);
      if (hoursEl) hoursEl.textContent = pad(hours);
      if (minsEl) minsEl.textContent = pad(mins);
      if (secsEl) secsEl.textContent = pad(secs);

      if (diff === 0 && !currentUnlockStatus.unlocked) {
        void refreshUnlockStatusFromServer();
      }
      updateButtonState();
    }

    updateCountdown();
    void refreshUnlockStatusFromServer();
    const countdownInterval = setInterval(updateCountdown, 1000);

    // 1. Global Snowfall
    const snowLayer = document.getElementById('snow-layer');
    if (snowLayer && !prefersReduced && snowLayer.childElementCount === 0) {
      const flakeColors = ['#1565C0', '#C92020', '#1B7A34', '#7A6F66'];
      for (let i = 0; i < 24; i++) {
        const flake = document.createElement('div');
        const isClose = i === 5 || i === 17;
        const isDrift = !isClose && i % 2 === 1;
        flake.className =
          'snowflake' + (isClose ? ' snowflake-close' : isDrift ? ' snowflake-drift' : '');
        const size = isClose ? 22 : 8 + (i % 4) * 3;
        flake.style.left = ((i * 4.1 + (i % 3) * 2) % 96) + '%';
        flake.style.width = size + 'px';
        flake.style.height = size + 'px';
        flake.style.animationDuration = (isClose ? 11 : 6.5 + (i % 5) * 2.1) + 's';
        flake.style.animationDelay = -(i * 0.85) + 's';
        flake.innerHTML =
          '<svg viewBox="0 0 16 16" fill="none" stroke="' +
          flakeColors[i % flakeColors.length] +
          '" stroke-width="' +
          (isClose ? '1.8' : '2') +
          '" stroke-linecap="round"><line x1="8" y1="1" x2="8" y2="15"/><line x1="1" y1="8" x2="15" y2="8"/><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg>';
        snowLayer.appendChild(flake);
      }
    }

    // 4. Button Click Star Particles
    const starBurstLayer = document.getElementById('star-burst-layer');
    function spawnStarParticles(btn: HTMLElement) {
      if (!starBurstLayer || prefersReduced || !btn) return;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const colors = ['#FFD43B', '#C92020', '#1B7A34', '#1565C0'];
      for (let s = 0; s < 6; s++) {
        const star = document.createElement('div');
        star.className = 'star-particle';
        const angle = (Math.PI * 2 * s) / 6;
        const dist = 26 + Math.random() * 18;
        star.style.left = cx + 'px';
        star.style.top = cy + 'px';
        star.style.setProperty('--tx', Math.round(Math.cos(angle) * dist) + 'px');
        star.style.setProperty('--ty', Math.round(Math.sin(angle) * dist) + 'px');
        star.innerHTML =
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="' +
          colors[s % colors.length] +
          '" stroke="#26211D" stroke-width="2"><path d="M12 2 L14.5 9 L22 9.5 L16 14 L18 21.5 L12 17 L6 21.5 L8 14 L2 9.5 L9.5 9 Z"/></svg>';
        starBurstLayer.appendChild(star);
        setTimeout(() => {
          if (star && star.parentNode) star.parentNode.removeChild(star);
        }, 700);
      }
    }

    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target && target.closest ? (target.closest('button') as HTMLElement | null) : null;
      if (btn) spawnStarParticles(btn);
    };
    document.addEventListener('click', handleDocClick);

    // 5. Screen Transitions & Lock Interactions
    const screenInvitation = document.getElementById('screen-invitation');
    const screenCard = document.getElementById('screen-card');
    const earlyLockModal = document.getElementById('early-lock-modal');
    const earlyLockCard = document.getElementById('early-lock-card');
    const btnDismissEarly = document.getElementById('btn-dismiss-early');
    const btnReplay = document.getElementById('btn-replay');

    function showEarlyLockModal() {
      if (btnOpenCard && !prefersReduced) {
        btnOpenCard.classList.remove('btn-shake');
        void btnOpenCard.offsetWidth;
        btnOpenCard.classList.add('btn-shake');
      }
      if (earlyLockModal) {
        earlyLockModal.classList.remove('hidden');
        earlyLockModal.classList.add('flex');
      }
      if (earlyLockCard && !prefersReduced) {
        earlyLockCard.classList.remove('paper-unfold');
        void earlyLockCard.offsetWidth;
        earlyLockCard.classList.add('paper-unfold');
      }
    }

    function hideEarlyLockModal() {
      if (earlyLockModal) {
        earlyLockModal.classList.add('hidden');
        earlyLockModal.classList.remove('flex');
      }
    }

    function showCard() {
      if (!isChristmasUnlocked()) {
        showEarlyLockModal();
        return;
      }
      hideEarlyLockModal();
      document.body.classList.add('paper-dots-festive');
      if (screenInvitation) screenInvitation.classList.add('hidden');
      if (screenCard) {
        screenCard.classList.remove('hidden');
        screenCard.classList.add('flex', 'card-enter');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      triggerConfetti();
    }

    function showInvitation() {
      document.body.classList.remove('paper-dots-festive');
      if (screenCard) {
        screenCard.classList.add('hidden');
        screenCard.classList.remove('flex', 'card-enter');
      }
      hideEarlyLockModal();
      if (screenInvitation) {
        screenInvitation.classList.remove('hidden');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const handleOpenCardClick = async () => {
      // Always verify with backend before unlocking
      const unlocked = await refreshUnlockStatusFromServer();
      if (unlocked) {
        showCard();
      } else {
        showEarlyLockModal();
      }
    };

    if (btnOpenCard) {
      btnOpenCard.addEventListener('click', handleOpenCardClick);
    }

    if (btnDismissEarly) {
      btnDismissEarly.addEventListener('click', hideEarlyLockModal);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hideEarlyLockModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    if (btnReplay) {
      btnReplay.addEventListener('click', showInvitation);
    }

    // 8. Santa Identity Reveal (snow builds a snowman + dramatic pause + chaotic confetti)
    const btnRevealSanta = document.getElementById('btn-reveal-santa') as HTMLButtonElement | null;
    const btnRevealSantaLabel = document.getElementById('btn-reveal-santa-label');
    const santaSilhouette = document.getElementById('santa-silhouette');
    const revealSnowmanStage = document.getElementById('reveal-snowman-stage');
    const santaPrompt = document.getElementById('santa-prompt');
    const santaRevealed = document.getElementById('santa-revealed');
    const wishesSection = document.getElementById('wishes-section');

    function spawnSnowBurst(anchorEl: HTMLElement | null) {
      if (!starBurstLayer || prefersReduced || !anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const puffColors = ['#FFFFFF', '#D0EBFF', '#FFFFFF', '#E7F5FF'];
      for (let p = 0; p < 18; p++) {
        const puff = document.createElement('div');
        puff.className = 'snow-burst-particle';
        const angle = (Math.PI * 2 * p) / 18;
        const dist = 36 + Math.random() * 64;
        puff.style.left = cx + 'px';
        puff.style.top = cy + 'px';
        puff.style.setProperty('--sx', Math.round(Math.cos(angle) * dist) + 'px');
        puff.style.setProperty('--sy', Math.round(Math.sin(angle) * dist - 20) + 'px');
        puff.style.animationDelay = (p % 3) * 70 + 'ms';
        const sz = 10 + (p % 3) * 4;
        puff.innerHTML =
          p % 2 === 0
            ? '<svg width="' +
              sz +
              '" height="' +
              sz +
              '" viewBox="0 0 16 16" fill="none" stroke="#1565C0" stroke-width="2" stroke-linecap="round"><line x1="8" y1="1" x2="8" y2="15"/><line x1="1" y1="8" x2="15" y2="8"/><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg>'
            : '<svg width="' +
              sz +
              '" height="' +
              sz +
              '" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="' +
              puffColors[p % puffColors.length] +
              '" stroke="#26211D" stroke-width="1.8"/></svg>';
        starBurstLayer.appendChild(puff);
        setTimeout(() => {
          if (puff && puff.parentNode) puff.parentNode.removeChild(puff);
        }, 1150);
      }
    }

    const handleRevealSanta = () => {
      if (!btnRevealSanta || !santaPrompt || !santaRevealed) return;
      btnRevealSanta.disabled = true;
      if (btnRevealSantaLabel) btnRevealSantaLabel.textContent = 'WAIT FOR IT... 🥁';
      if (santaSilhouette) santaSilhouette.classList.add('hidden');
      if (revealSnowmanStage) {
        revealSnowmanStage.classList.remove('hidden');
        revealSnowmanStage.classList.add('flex');
      }
      spawnSnowBurst(revealSnowmanStage || btnRevealSanta);
      const pauseMs = prefersReduced ? 0 : 1400;
      setTimeout(() => {
        santaPrompt.classList.add('hidden');
        santaRevealed.classList.remove('hidden');
        santaRevealed.classList.add('flex', 'card-enter');
        triggerConfetti();
        if (wishesSection) {
          wishesSection.classList.remove('hidden');
          wishesSection.classList.add('flex', 'card-enter');
        }
      }, pauseMs);
    };
    if (btnRevealSanta) {
      btnRevealSanta.addEventListener('click', handleRevealSanta);
    }

    // 9. Three Wishes Gift Box Interactions (Connected to POST /api/wishes)
    const wishBoxes = Array.from(document.querySelectorAll('.wish-box'));

    // Create or reuse feedback banner inside wishes-section
    let wishFeedbackEl = document.getElementById('wish-feedback-banner');
    if (!wishFeedbackEl && wishesSection) {
      wishFeedbackEl = document.createElement('div');
      wishFeedbackEl.id = 'wish-feedback-banner';
      wishFeedbackEl.className = 'hidden w-full max-w-xl rounded-md border-2 px-4 py-2 font-body text-body-sm';
      wishFeedbackEl.setAttribute('role', 'status');
      wishesSection.appendChild(wishFeedbackEl);
    }

    function showWishFeedback(message: string, type: 'error' | 'success') {
      if (!wishFeedbackEl) return;
      wishFeedbackEl.textContent = message;
      wishFeedbackEl.classList.remove(
        'hidden',
        'bg-primary-container',
        'text-on-primary-container',
        'border-primary',
        'bg-mint-paper',
        'text-on-mint-paper',
        'border-on-surface'
      );
      if (type === 'error') {
        wishFeedbackEl.classList.add(
          'bg-primary-container',
          'text-on-primary-container',
          'border-primary'
        );
      } else {
        wishFeedbackEl.classList.add('bg-mint-paper', 'text-on-mint-paper', 'border-on-surface');
      }
    }

    function clearWishFeedback() {
      if (!wishFeedbackEl) return;
      wishFeedbackEl.classList.add('hidden');
      wishFeedbackEl.textContent = '';
    }

    let isSubmittingWishes = false;
    let wishesAlreadySent = false;
    let pendingIdempotencyKey: string | null = null;

    function openWishBox(box: Element) {
      const trigger = box.querySelector('.wish-trigger');
      const form = box.querySelector('.wish-form');
      const input = box.querySelector('.wish-input') as HTMLInputElement | null;
      const lid = box.querySelector('.wish-lid');

      box.classList.remove('gift-bounce');
      if (lid) lid.setAttribute('transform', 'translate(4, -6) rotate(-10 32 23)');
      if (trigger) trigger.classList.add('hidden');
      if (form) {
        form.classList.remove('hidden');
        form.classList.add('flex', 'card-enter');
      }
      if (input) input.focus();
    }

    function setSubmittingState(submitting: boolean) {
      isSubmittingWishes = submitting;
      wishBoxes.forEach((box) => {
        const input = box.querySelector('.wish-input') as HTMLInputElement | null;
        const submitBtn = box.querySelector('.wish-submit') as HTMLButtonElement | null;
        const label = submitBtn?.querySelector('span');
        if (input) input.disabled = submitting;
        if (submitBtn) {
          submitBtn.disabled = submitting;
          submitBtn.classList.toggle('opacity-60', submitting);
        }
        if (label) {
          label.textContent = submitting ? 'SENDING TO SANTA... 🛷' : 'SEND TO SANTA 🎅';
        }
      });
    }

    async function handleAllThreeWishesSubmit() {
      if (isSubmittingWishes || wishesAlreadySent) return;
      clearWishFeedback();

      const values: string[] = [];
      for (let i = 0; i < wishBoxes.length; i++) {
        const box = wishBoxes[i];
        const input = box.querySelector('.wish-input') as HTMLInputElement | null;
        const val = input ? input.value.trim() : '';

        if (!val) {
          openWishBox(box);
          showWishFeedback(
            `Please enter Wish #${i + 1} too! Santa needs all 3 wishes together. 🎅`,
            'error'
          );
          return;
        }
        if (val.length > MAX_WISH_LENGTH) {
          openWishBox(box);
          showWishFeedback(
            `Wish #${i + 1} is too long (max ${MAX_WISH_LENGTH} characters).`,
            'error'
          );
          return;
        }
        values.push(val);
      }

      if (!pendingIdempotencyKey && typeof crypto !== 'undefined' && crypto.randomUUID) {
        pendingIdempotencyKey = crypto.randomUUID();
      }

      setSubmittingState(true);

      try {
        const response = await fetch('/api/wishes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            wishes: values,
            idempotencyKey: pendingIdempotencyKey ?? undefined,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          success?: boolean;
          error?: string;
        };

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || 'Could not deliver your wishes to Santa. Please try again!'
          );
        }

        // Only mark boxes as sent after confirmed database storage
        wishesAlreadySent = true;
        pendingIdempotencyKey = null;

        wishBoxes.forEach((box, idx) => {
          const form = box.querySelector('.wish-form');
          const sentBox = box.querySelector('.wish-sent');
          const echo = box.querySelector('.wish-echo');
          if (echo) echo.textContent = '"' + values[idx] + '"';
          if (form) form.classList.add('hidden');
          if (sentBox) {
            sentBox.classList.remove('hidden');
            sentBox.classList.add('flex', 'card-enter');
          }
        });

        showWishFeedback(
          'All 3 wishes have been safely delivered to Santa at the North Pole! 🎄✨',
          'success'
        );
      } catch (err) {
        setSubmittingState(false);
        showWishFeedback(
          err instanceof Error
            ? err.message
            : 'Network error while sending wishes. Please try again!',
          'error'
        );
      }
    }

    wishBoxes.forEach((box) => {
      const trigger = box.querySelector('.wish-trigger');
      const input = box.querySelector('.wish-input') as HTMLInputElement | null;
      const submitBtn = box.querySelector('.wish-submit');

      if (input) {
        input.maxLength = MAX_WISH_LENGTH;
        input.addEventListener('input', () => {
          pendingIdempotencyKey = null;
        });
      }

      if (trigger) {
        trigger.addEventListener('click', () => {
          if (!wishesAlreadySent) openWishBox(box);
        });
      }

      if (submitBtn) {
        submitBtn.addEventListener('click', () => {
          void handleAllThreeWishesSubmit();
        });
      }
    });

    // 12. Interactive Gift Box Opening & Book Reveal
    const btnOpenGift = document.getElementById('btn-open-gift');
    const mainGiftSvg = document.getElementById('main-gift-svg');
    const giftClosedView = document.getElementById('gift-closed-view');
    const giftRevealPanel = document.getElementById('gift-reveal-panel');
    const bookRevealStage = document.getElementById('book-reveal-stage');
    const btnOneLastThing = document.getElementById('btn-one-last-thing');
    const oneLastThingNote = document.getElementById('one-last-thing-note');
    const btnRewrapGift = document.getElementById('btn-rewrap-gift');
    let giftAnimating = false;

    const handleOpenGift = () => {
      if (!mainGiftSvg || !giftClosedView || !giftRevealPanel || giftAnimating) return;
      giftAnimating = true;
      mainGiftSvg.classList.remove('gift-bounce');

      if (prefersReduced) {
        giftClosedView.classList.add('hidden');
        giftRevealPanel.classList.remove('hidden');
        giftRevealPanel.classList.add('flex');
        giftAnimating = false;
        return;
      }

      mainGiftSvg.classList.add('gift-opening');
      setTimeout(() => {
        triggerConfetti();
      }, 580);
      setTimeout(() => {
        giftClosedView.classList.add('hidden');
        giftRevealPanel.classList.remove('hidden');
        giftRevealPanel.classList.add('flex', 'card-enter');
        if (bookRevealStage && bookRevealStage.scrollIntoView) {
          bookRevealStage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        giftAnimating = false;
      }, 1250);
    };

    if (btnOpenGift && mainGiftSvg && giftClosedView && giftRevealPanel) {
      btnOpenGift.addEventListener('click', handleOpenGift);
    }

    const handleOneLastThing = () => {
      if (!btnOneLastThing || !oneLastThingNote) return;
      const isShown = btnOneLastThing.getAttribute('aria-expanded') === 'true';
      btnOneLastThing.setAttribute('aria-expanded', isShown ? 'false' : 'true');
      if (isShown) {
        oneLastThingNote.classList.add('hidden');
        oneLastThingNote.classList.remove('card-enter');
      } else {
        oneLastThingNote.classList.remove('hidden');
        oneLastThingNote.classList.add('card-enter');
      }
    };

    if (btnOneLastThing && oneLastThingNote) {
      btnOneLastThing.addEventListener('click', handleOneLastThing);
    }

    const handleRewrapGift = () => {
      if (!mainGiftSvg || !giftClosedView || !giftRevealPanel) return;
      giftRevealPanel.classList.add('hidden');
      giftRevealPanel.classList.remove('flex', 'card-enter');
      if (oneLastThingNote && btnOneLastThing) {
        oneLastThingNote.classList.add('hidden');
        oneLastThingNote.classList.remove('card-enter');
        btnOneLastThing.setAttribute('aria-expanded', 'false');
      }
      mainGiftSvg.classList.remove('gift-opening');
      mainGiftSvg.classList.add('gift-bounce');
      giftClosedView.classList.remove('hidden');
      giftAnimating = false;
    };

    if (btnRewrapGift && mainGiftSvg && giftClosedView && giftRevealPanel) {
      btnRewrapGift.addEventListener('click', handleRewrapGift);
    }

    // 13. Occasional Floating Stars, Sealed Envelope, 2027 Star & Hidden Stickers
    if (snowLayer && !prefersReduced && !snowLayer.querySelector('.floating-star')) {
      for (let fs = 0; fs < 5; fs++) {
        const fStar = document.createElement('div');
        fStar.className = 'floating-star';
        fStar.style.left = 10 + fs * 19 + '%';
        fStar.style.width = 14 + (fs % 2) * 4 + 'px';
        fStar.style.height = 14 + (fs % 2) * 4 + 'px';
        fStar.style.animationDuration = 15 + fs * 2.5 + 's';
        fStar.style.animationDelay = -(fs * 3.2) + 's';
        fStar.innerHTML =
          '<svg viewBox="0 0 24 24" fill="#FFD43B" stroke="#26211D" stroke-width="1.8"><path d="M12 2 L14.5 9 L22 9.5 L16 14 L18 21.5 L12 17 L6 21.5 L8 14 L2 9.5 L9.5 9 Z"/></svg>';
        snowLayer.appendChild(fStar);
      }
    }

    const btnOpenEnvelope = document.getElementById('btn-open-envelope');
    const envelopeSvg = document.getElementById('envelope-svg');
    const envelopeLetter = document.getElementById('envelope-letter');
    const envelopeCta = document.getElementById('envelope-cta');

    const handleOpenEnvelope = () => {
      if (!btnOpenEnvelope || !envelopeSvg || !envelopeLetter) return;
      const isOpen = btnOpenEnvelope.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        btnOpenEnvelope.setAttribute('aria-expanded', 'false');
        envelopeSvg.classList.remove('envelope-opened');
        envelopeLetter.classList.add('hidden');
        envelopeLetter.classList.remove('flex', 'card-enter');
        if (envelopeCta) envelopeCta.textContent = 'SEALED FOR RHIANNON — TAP TO OPEN ✉️';
      } else {
        btnOpenEnvelope.setAttribute('aria-expanded', 'true');
        envelopeSvg.classList.add('envelope-opened');
        envelopeLetter.classList.remove('hidden');
        envelopeLetter.classList.add('flex', 'card-enter');
        if (envelopeCta) envelopeCta.textContent = 'OPENED! (TAP TO FOLD BACK) 💌';
      }
    };

    if (btnOpenEnvelope && envelopeSvg && envelopeLetter) {
      btnOpenEnvelope.addEventListener('click', handleOpenEnvelope);
    }

    const btnStar2027 = document.getElementById('btn-star-2027');
    const star2027Wish = document.getElementById('star-2027-wish');

    const handleStar2027 = () => {
      if (!btnStar2027 || !star2027Wish) return;
      const expanded = btnStar2027.getAttribute('aria-expanded') === 'true';
      btnStar2027.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      if (expanded) {
        star2027Wish.classList.add('hidden');
        star2027Wish.classList.remove('card-enter');
      } else {
        star2027Wish.classList.remove('hidden');
        star2027Wish.classList.add('card-enter');
      }
    };

    if (btnStar2027 && star2027Wish) {
      btnStar2027.addEventListener('click', handleStar2027);
    }

    const hiddenStickers = Array.from(document.querySelectorAll('.hidden-sticker'));
    const stickerCountEl = document.getElementById('sticker-count');
    const foundStickerIds: Record<string, boolean> = {};
    const stickerHandlers: Array<{ el: Element; handler: () => void }> = [];

    hiddenStickers.forEach((sticker) => {
      const handler = () => {
        const sid = sticker.getAttribute('data-sticker-id');
        const msg = sticker.getAttribute('data-sticker-msg') || 'Found!';
        if (sid && !foundStickerIds[sid]) {
          foundStickerIds[sid] = true;
          if (stickerCountEl) {
            stickerCountEl.textContent = String(Object.keys(foundStickerIds).length);
          }
        }
        if (!prefersReduced) {
          sticker.classList.remove('sticker-found-pop');
          void (sticker as HTMLElement).offsetWidth;
          sticker.classList.add('sticker-found-pop');
        }
        const toast = sticker.nextElementSibling;
        if (toast && toast.classList.contains('sticker-toast')) {
          toast.textContent = msg;
          toast.classList.remove('hidden');
          setTimeout(() => {
            toast.classList.add('hidden');
          }, 1800);
        }
      };
      sticker.addEventListener('click', handler);
      stickerHandlers.push({ el: sticker, handler });
    });

    // 10. Ending Section — Final Santa Flyby when scrolled into view
    const endingSection = document.getElementById('ending-section');
    let endingFlyTriggered = false;
    let endingObs: IntersectionObserver | null = null;
    if (endingSection && 'IntersectionObserver' in window) {
      endingObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !endingFlyTriggered) {
              endingFlyTriggered = true;
              launchSantaFlyby('MERRY CHRISTMAS RHIANNON!! 🎄');
            }
          });
        },
        { threshold: 0.4 }
      );
      endingObs.observe(endingSection);
    }

    // 14. Compact Floating Vintage Vinyl Music Player (Local Jingle Bells Instrumental)
    const vinylPlayer = document.getElementById('vinyl-player');
    const btnVinylToggle = document.getElementById('btn-vinyl-toggle');
    const vinylAudio = document.getElementById('vinyl-audio') as HTMLAudioElement | null;

    if (vinylAudio) {
      vinylAudio.volume = 0.55;
      vinylAudio.loop = true;
    }

    const setVinylUiState = (playing: boolean) => {
      if (!vinylPlayer || !btnVinylToggle) return;
      vinylPlayer.setAttribute('data-playing', playing ? 'true' : 'false');
      btnVinylToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
      btnVinylToggle.setAttribute(
        'aria-label',
        playing ? 'Pause soft Jingle Bells music' : 'Play soft Jingle Bells music'
      );
    };

    const handleVinylToggle = async () => {
      if (!vinylPlayer || !btnVinylToggle || !vinylAudio) return;
      const isPlaying = vinylPlayer.getAttribute('data-playing') === 'true';

      if (isPlaying) {
        vinylAudio.pause();
        setVinylUiState(false);
        return;
      }

      try {
        await vinylAudio.play();
        setVinylUiState(true);
      } catch {
        // Respect browser autoplay / playback restrictions
        setVinylUiState(false);
      }
    };

    const onVinylEnded = () => setVinylUiState(false);

    // Attempt autoplay on page open; if blocked by browser policy, start on first user gesture
    let userToggledVinyl = false;
    let firstGestureHandler: ((e: Event) => void) | null = null;

    const cleanupFirstGesture = () => {
      if (!firstGestureHandler) return;
      document.removeEventListener('pointerdown', firstGestureHandler);
      document.removeEventListener('touchstart', firstGestureHandler);
      document.removeEventListener('click', firstGestureHandler);
      document.removeEventListener('keydown', firstGestureHandler);
      firstGestureHandler = null;
    };

    const tryAutoplayVinyl = async () => {
      if (!vinylAudio || userToggledVinyl) return;
      try {
        await vinylAudio.play();
        setVinylUiState(true);
        cleanupFirstGesture();
      } catch {
        setVinylUiState(false);
      }
    };

    const onVinylBtnClick = async () => {
      userToggledVinyl = true;
      cleanupFirstGesture();
      await handleVinylToggle();
    };

    if (vinylPlayer && btnVinylToggle) {
      btnVinylToggle.addEventListener('click', onVinylBtnClick);
    }
    if (vinylAudio) {
      vinylAudio.addEventListener('ended', onVinylEnded);
      firstGestureHandler = (e: Event) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest && target.closest('#btn-vinyl-toggle')) return;
        if (!userToggledVinyl && vinylAudio.paused) {
          void tryAutoplayVinyl();
        }
      };
      document.addEventListener('pointerdown', firstGestureHandler, { passive: true });
      document.addEventListener('touchstart', firstGestureHandler, { passive: true });
      document.addEventListener('click', firstGestureHandler, { passive: true });
      document.addEventListener('keydown', firstGestureHandler, { passive: true });
      void tryAutoplayVinyl();
    }

    return () => {
      cleanupFirstGesture();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('click', handleDocClick);
      document.removeEventListener('keydown', handleKeyDown);
      clearInterval(countdownInterval);
      if (santaTimer) clearTimeout(santaTimer);
      if (vinylAudio) {
        vinylAudio.pause();
        vinylAudio.removeEventListener('ended', onVinylEnded);
      }
      if (endingObs) endingObs.disconnect();
      if (btnOpenCard) btnOpenCard.removeEventListener('click', handleOpenCardClick);
      if (btnDismissEarly) btnDismissEarly.removeEventListener('click', hideEarlyLockModal);
      if (btnReplay) btnReplay.removeEventListener('click', showInvitation);
      if (btnRevealSanta) btnRevealSanta.removeEventListener('click', handleRevealSanta);
      if (btnOpenGift) btnOpenGift.removeEventListener('click', handleOpenGift);
      if (btnOneLastThing) btnOneLastThing.removeEventListener('click', handleOneLastThing);
      if (btnRewrapGift) btnRewrapGift.removeEventListener('click', handleRewrapGift);
      if (btnOpenEnvelope) btnOpenEnvelope.removeEventListener('click', handleOpenEnvelope);
      if (btnStar2027) btnStar2027.removeEventListener('click', handleStar2027);
      if (btnVinylToggle) btnVinylToggle.removeEventListener('click', onVinylBtnClick);
      stickerHandlers.forEach(({ el, handler }) => {
        el.removeEventListener('click', handler);
      });
    };
  }, [initialUnlockStatus]);

  return null;
}
