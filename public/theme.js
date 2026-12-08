// Apply the saved/system theme before React and styles paint.
      (() => {
        let saved;
        try { saved = localStorage.getItem('padel-theme'); } catch {}
        document.documentElement.dataset.theme = saved === 'light' || saved === 'dark'
          ? saved
          : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      })();
