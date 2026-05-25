// ─── STYLES ───────────────────────────────────────────────────────────────────
export const injectStyles = () => {
    if (document.getElementById("cafehop-styles")) return;
    const s = document.createElement("style");
    s.id = "cafehop-styles";
    s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=DM+Sans:wght@300;400;500;600&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}

    /* ── COLOR PALETTE (UPDATED ONLY) ───────────────────────────────────────── */
    :root{
      --bg:#F5F5DC;           
      --surface:#FFFFFF;      
      --border:rgba(61,33,26,.25);      
      --ink:#3D211A;          
      --ink-soft:rgba(61,33,26,.75);     
      --ink-muted:rgba(61,33,26,.55);    

      --primary:#3D211A;      
      --primary-dark:#2A1713; 
      --primary-light:#F5F5DC;

      --accent:#3D211A;       
      --accent-dark:#2A1713;  
      --accent-light:#F5F5DC; 

      --ok:#3D211A;           
      --ok-bg:#F5F5DC;

      --warn:#3D211A;         
      --warn-bg:#F5F5DC;

      --danger:#3D211A;       
      --danger-bg:#F5F5DC;

      --hero-from:#3D211A;    
      --hero-to:#2A1713;
    }

    body{font-family:'DM Sans',sans-serif;background:var(--bg);color:var(--ink)}

    @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes spin{to{transform:rotate(360deg)}}
    @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(30px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
    .fade-up{animation:fadeUp .4s ease both}
    .fade-in{animation:fadeIn .3s ease both}

    /* Spinner */
    .spinner{display:inline-block;width:16px;height:16px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite;vertical-align:middle;margin-right:8px}

    /* Toast — uses bold text labels + icons, not color alone */
    .toast{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);padding:12px 24px;border-radius:10px;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:600;color:#fff;z-index:9999;animation:toastIn .35s ease both;pointer-events:none;white-space:nowrap;box-shadow:0 4px 20px rgba(0,0,0,.25);border-left:5px solid rgba(255,255,255,.5)}
    .toast-success{background:var(--ok)}
    .toast-error{background:var(--danger)}
    .toast-info{background:var(--primary)}

    /* Overlay */
    .overlay{position:fixed;inset:0;background:rgba(13,27,42,.6);z-index:800;display:flex;align-items:center;justify-content:center;animation:fadeIn .2s ease;padding:24px}

    /* Navbar */
    .navbar{background:var(--surface);display:flex;align-items:center;justify-content:space-between;padding:0 32px;height:64px;border-bottom:2px solid var(--primary);position:sticky;top:0;z-index:100;box-shadow:0 2px 12px rgba(0,87,184,.08)}
    .navbar-logo{font-family:'Playfair Display',serif;font-size:22px;font-weight:700;color:var(--ink);cursor:pointer;letter-spacing:-.3px}
    .navbar-logo span{color:var(--primary)}
    .navbar-right{display:flex;align-items:center;gap:12px}

    /* Avatars */
    .avatar{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;border:2px solid var(--border)}
    .avatar-owner{background:var(--primary);color:#fff;border-color:var(--primary)}
    .avatar-user{background:var(--primary-light);color:var(--primary);border-color:var(--primary)}

    /* Buttons */
    .btn{font-family:'DM Sans',sans-serif;cursor:pointer;border-radius:8px;font-weight:600;transition:all .2s;border:none;letter-spacing:.1px}
    .btn-primary{background:var(--primary);color:#fff;padding:12px;width:100%;font-size:15px;border-radius:9px;margin-top:6px}
    .btn-primary:hover{background:var(--primary-dark)}
    .btn-primary:disabled{background:#aaa;cursor:not-allowed;opacity:.7}
    .btn-outline{background:transparent;border:2px solid var(--primary);color:var(--primary);padding:12px;width:100%;font-size:15px;border-radius:9px;margin-top:8px}
    .btn-outline:hover{background:var(--primary);color:#fff}
    .btn-nav{padding:7px 18px;font-size:13px;border-radius:8px}
    .btn-auth{padding:8px 20px;font-size:14px;border-radius:8px}
    .btn-sm{padding:9px 20px;font-size:13px;border-radius:9px;font-family:'DM Sans',sans-serif;cursor:pointer;font-weight:600;transition:all .2s}

    /* Forms */
    .form-input{width:100%;padding:11px 14px;border:2px solid var(--border);border-radius:9px;font-family:'DM Sans',sans-serif;font-size:14px;color:var(--ink);outline:none;background:var(--surface);transition:border-color .2s}
    .form-input:focus{border-color:var(--primary);background:#fff;box-shadow:0 0 0 3px var(--primary-light)}
    .form-error{font-size:11px;color:var(--danger);margin-top:4px;font-weight:600}
    .form-hint{font-size:11px;color:var(--ink-muted);margin-bottom:8px;line-height:1.7}

    /* Cards */
    .card{background:var(--surface);border-radius:14px;box-shadow:0 2px 12px rgba(13,27,42,.08);border:1px solid var(--border)}
    .card-hover{transition:transform .25s,box-shadow .25s,border-color .25s;cursor:pointer}
    .card-hover:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(0,87,184,.15)!important;border-color:var(--primary)!important}

    /* Auth */
    .auth-wrap{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg);padding:24px}
    .auth-card{background:var(--surface);border-radius:20px;padding:40px 36px;box-shadow:0 8px 40px rgba(0,87,184,.12);width:100%;max-width:440px;border:1px solid var(--border)}
    .auth-avatar{width:72px;height:72px;background:var(--primary-light);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;flex-shrink:0;border:2px solid var(--primary)}

    /* Typography */
    .section-title{font-family:'Playfair Display',serif;font-size:20px;font-weight:700;color:var(--ink)}
    .tag{font-size:11px;padding:3px 10px;border-radius:20px;background:var(--primary-light);color:var(--primary);font-weight:600;border:1px solid rgba(0,87,184,.2)}
    .tag-lg{font-size:12px;padding:4px 12px;border-radius:20px;background:var(--accent-light);color:var(--accent-dark);font-weight:700;border:1px solid rgba(232,119,34,.25)}
    .label{font-size:11px;font-weight:700;color:var(--ink-muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px}

    /* Menu row */
    .menu-row{display:grid;grid-template-columns:52px 1fr 100px 80px 130px 80px;gap:12px;padding:12px 20px;border-bottom:1px solid var(--border);align-items:center;background:var(--surface);transition:background .15s}
    .menu-row:hover{background:var(--primary-light)}

    /* Stat cards */
    .stat-card{background:var(--surface);border-radius:14px;padding:20px 24px;box-shadow:0 2px 12px rgba(13,27,42,.07);flex:1 1 150px;border:1px solid var(--border)}
    .stat-value{font-size:28px;font-weight:700;font-family:'Playfair Display',serif}

    /* Drop zone */
    .drop-zone{border-radius:10px;overflow:hidden;position:relative;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s}

    /* Owner hero */
    .owner-hero{background:linear-gradient(135deg,var(--hero-from),var(--hero-to));padding:32px 32px 0}

    /* Tab buttons */
    .tab-btn{padding:12px 20px;border:none;font-family:'DM Sans',sans-serif;font-size:14px;cursor:pointer;border-radius:10px 10px 0 0;transition:all .2s}

    /* Delete modal */
    .delete-modal{background:var(--surface);border-radius:20px;padding:36px 32px;max-width:420px;width:100%;position:relative;box-shadow:0 24px 64px rgba(0,0,0,.22);border:1px solid var(--border)}
    .delete-checklist{background:var(--danger-bg);border:2px solid var(--danger);border-radius:10px;padding:14px 16px;margin-bottom:20px}
    .delete-item{display:flex;align-items:flex-start;gap:8px;font-size:13px;color:var(--danger);margin-bottom:8px;font-weight:500}
    .delete-item:last-child{margin-bottom:0}

    /* Danger zone */
    .danger-zone{margin-top:36px;padding-top:28px;border-top:2px solid var(--danger-bg)}
    .danger-row{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-radius:10px;border:2px solid var(--danger);background:var(--danger-bg)}

    /* Loading */
    .loading-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:72px 0;gap:16px;color:var(--ink-muted)}

    /* Focus outline for keyboard accessibility */
    *:focus-visible{outline:3px solid var(--primary);outline-offset:2px}

    input[type='time']{cursor:pointer;color-scheme:light}
  `;
    document.head.appendChild(s);
};
