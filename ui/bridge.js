(function () {
  'use strict';

  var seq = 0;
  var waiting = new Map();

  window.__ipcReply = function (reply) {
    if (!reply || !waiting.has(reply.id)) return;
    var done = waiting.get(reply.id);
    waiting.delete(reply.id);
    done(reply);
  };

  function post(obj) {
    if (window.ipc && window.ipc.postMessage) window.ipc.postMessage(JSON.stringify(obj));
  }

  function call(obj, timeoutMs) {
    return new Promise(function (resolve) {
      var id = ++seq;
      waiting.set(id, resolve);
      post(Object.assign({ id: id }, obj));
      setTimeout(function () {
        if (waiting.has(id)) {
          waiting.delete(id);
          resolve({});
        }
      }, timeoutMs || 1200);
    });
  }

  window.casioWindow = {
    minimize: function () { post({ cmd: 'minimize' }); },
    close: function () { post({ cmd: 'close' }); },
    getOwnership: function () {
      return call({ cmd: 'getOwnership' }, 500).then(function (r) {
        return { confirmed: !!(r && r.confirmed) };
      });
    },
    setOwnership: function () {
      return call({ cmd: 'setOwnership' }, 500);
    },
    getSettings: function () {
      return call({ cmd: 'getSettings' }).then(function (r) {
        return r && r.settings && typeof r.settings === 'object' ? r.settings : {};
      });
    },
    setSettings: function (settings) {
      return call({ cmd: 'setSettings', settings: settings });
    },
    setScale: function (scale) {
      return call({ cmd: 'setScale', scale: scale }).then(function (r) {
        if (r && typeof r.scale === 'number') return r;
        return { scale: Math.max(0.45, Math.min(1.4, scale)), min: 0.45, max: 1.4 };
      });
    },
    getLimits: function () {
      return call({ cmd: 'getLimits' }).then(function (r) {
        if (r && typeof r.min === 'number') return r;
        return { min: 0.45, max: 1.4 };
      });
    }
  };

  var solar = document.getElementById('solar-panel');

  var drag = null;
  var pendingSolar = null;
  var SOLAR_DRAG_PX = 6;

  function screenPoint(e) {
    var scale = window.devicePixelRatio || 1;
    return {
      x: Math.round((e.screenX || 0) * scale),
      y: Math.round((e.screenY || 0) * scale)
    };
  }

  function blocksDrag(target) {
    if (!target || !target.closest) return false;
    return !!(
      target.closest('button') ||
      target.closest('[data-key]') ||
      target.closest('[data-shift-key]') ||
      target.closest('#ownership-gate') ||
      target.closest('#calc-cover')
    );
  }

  function beginDrag(e, target, point) {
    drag = { id: e.pointerId, lastMove: 0, pending: null };
    document.body.classList.add('is-dragging');
    post({ cmd: 'dragStart', x: point.x, y: point.y, ptrType: e.pointerType || 'mouse' });
    try { (target || e.target).setPointerCapture(e.pointerId); } catch (err) {}
  }

  function endDrag(pointerId) {
    if (pendingSolar && (pointerId === undefined || pendingSolar.id === pointerId)) {
      pendingSolar = null;
    }
    if (!drag) return;
    if (pointerId !== undefined && drag.id !== pointerId) return;
    if (drag.pending) {
      var point = drag.pending;
      drag.pending = null;
      post({ cmd: 'dragMove', x: point.x, y: point.y });
    }
    drag = null;
    document.body.classList.remove('is-dragging');
    post({ cmd: 'dragEnd' });
    setTimeout(function () { window.__casioJustDragged = false; }, 60);
  }

  document.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    if (e.isPrimary === false) return;
    if (drag || blocksDrag(e.target)) return;
    var point = screenPoint(e);
    // solar panel minimizes on tap, drags if u actually move it
    if (e.target && e.target.closest && e.target.closest('#solar-panel')) {
      pendingSolar = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        point: point,
        target: e.target
      };
      return;
    }
    beginDrag(e, e.target, point);
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  document.addEventListener('pointermove', function (e) {
    if (pendingSolar && pendingSolar.id === e.pointerId) {
      if (Math.hypot(e.clientX - pendingSolar.startX, e.clientY - pendingSolar.startY) >= SOLAR_DRAG_PX) {
        var ps = pendingSolar;
        pendingSolar = null;
        window.__casioJustDragged = true;
        beginDrag(e, ps.target, ps.point);
      } else {
        return;
      }
    }
    if (!drag || drag.id !== e.pointerId) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      endDrag(e.pointerId);
      return;
    }
    var point = screenPoint(e);
    var now = performance.now();
    if (now - drag.lastMove < 8) {
      drag.pending = point;
      return;
    }
    drag.lastMove = now;
    drag.pending = null;
    post({ cmd: 'dragMove', x: point.x, y: point.y });
  }, { passive: true });

  document.addEventListener('pointerup', function (e) {
    endDrag(e.pointerId);
  });

  document.addEventListener('pointercancel', function (e) {
    endDrag(e.pointerId);
  });

  document.addEventListener('lostpointercapture', function (e) {
    endDrag(e.pointerId);
  });

  window.addEventListener('blur', function () {
    endDrag();
  });

  
  document.addEventListener('keydown', function (e) {
    if (solar && document.activeElement === solar) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        solar.click();
        return;
      }
      if (e.key === 'Tab' || e.key === 'Shift') return;
    }
    var key = null;
    if (e.key === 'Shift') key = 'SHIFT';
    else if (e.key === 'CapsLock') key = 'ALPHA';
    else if (e.key === 'Tab') key = 'MODE';
    if (!key) return;
    e.preventDefault();
    var btn = document.querySelector('[data-key="' + key + '"]');
    if (btn) btn.click();
  });

  
  window.addEventListener('load', function () {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { post({ cmd: 'ready' }); });
    });
  });
})();