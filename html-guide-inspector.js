/*
 * HTML Guide Inspector
 * CDN-ready, dependency-free visual HTML/CSS box-model inspector.
 *
 * Usage:
 *   <script>
 *     window.HTML_GUIDE_INSPECTOR_CONFIG = {
 *       autoStart: true,
 *       showControl: true,
 *       rootSelector: 'body'
 *     };
 *   </script>
 *   <script src="https://cdn.example.com/html-guide-inspector.min.js"></script>
 */
(function htmlGuideInspectorBootstrap(window, document) {
  'use strict';

  var GLOBAL_NAME = 'HtmlGuideInspector';
  var CONFIG_NAME = 'HTML_GUIDE_INSPECTOR_CONFIG';
  var INSTANCE_KEY = '__htmlGuideInspectorInstance__';
  var STYLE_ID = 'hgi-style';
  var HOST_ID = 'hgi-host';

  if (window[INSTANCE_KEY] && typeof window[INSTANCE_KEY].destroy === 'function') {
    window[INSTANCE_KEY].destroy();
  }

  var DEFAULTS = {
    autoStart: true,
    enabled: true,
    showControl: true,
    rootSelector: 'body',
    shortcut: true,
    shortcutKey: 's',
    lockOnClick: true,
    showMargin: true,
    showPadding: true,
    showSize: true,
    showGap: true,
    showSummary: true,
    zIndex: 2147483000,
    colors: {
      border: '#d92d20',
      content: '#2563eb',
      margin: '#d97706',
      gap: '#7c3aed',
      arrow: '#111827'
    }
  };

  function mergeConfig(base, override) {
    var output = {};
    var key;

    for (key in base) {
      if (Object.prototype.hasOwnProperty.call(base, key)) {
        if (key === 'colors') {
          output.colors = Object.assign({}, base.colors);
        } else {
          output[key] = base[key];
        }
      }
    }

    if (override && typeof override === 'object') {
      for (key in override) {
        if (Object.prototype.hasOwnProperty.call(override, key)) {
          if (key === 'colors' && override.colors) {
            output.colors = Object.assign({}, output.colors, override.colors);
          } else {
            output[key] = override[key];
          }
        }
      }
    }

    return output;
  }

  function toNumber(value) {
    var parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function round(value) {
    return Math.round(value * 100) / 100;
  }

  function formatPx(value) {
    return round(value) + 'px';
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function createSvgNode(tagName, attributes) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tagName);
    Object.keys(attributes || {}).forEach(function setAttribute(name) {
      node.setAttribute(name, String(attributes[name]));
    });
    return node;
  }

  function getElementName(element) {
    if (!element || !element.tagName) {
      return 'unknown';
    }

    if (element.id) {
      return element.tagName.toLowerCase() + '#' + element.id;
    }

    var classes = Array.prototype.slice
      .call(element.classList || [])
      .filter(function filterClass(name) {
        return name.indexOf('hgi-') !== 0;
      })
      .slice(0, 3)
      .join('.');

    return classes
      ? element.tagName.toLowerCase() + '.' + classes
      : element.tagName.toLowerCase();
  }

  function compactBoxValues(top, right, bottom, left) {
    var values = [formatPx(top), formatPx(right), formatPx(bottom), formatPx(left)];

    if (top === right && right === bottom && bottom === left) {
      return values[0];
    }

    if (top === bottom && right === left) {
      return values[0] + ' ' + values[1];
    }

    if (right === left) {
      return values[0] + ' ' + values[1] + ' ' + values[2];
    }

    return values.join(' ');
  }

  function injectStyle(config) {
    var previous = document.getElementById(STYLE_ID);
    if (previous) {
      previous.remove();
    }

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + HOST_ID + ' {',
      '  all: initial;',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: ' + config.zIndex + ';',
      '  pointer-events: none;',
      '  font-family: Arial, sans-serif;',
      '}',
      '#' + HOST_ID + ' *, #' + HOST_ID + ' *::before, #' + HOST_ID + ' *::after {',
      '  box-sizing: border-box;',
      '}',
      '#hgi-svg {',
      '  position: absolute;',
      '  inset: 0;',
      '  width: 100%;',
      '  height: 100%;',
      '  overflow: visible;',
      '  pointer-events: none;',
      '}',
      '.hgi-label {',
      '  position: absolute;',
      '  z-index: 4;',
      '  padding: 4px 7px;',
      '  color: #111827;',
      '  background: rgba(255,255,255,.97);',
      '  border: 1px solid rgba(17,24,39,.22);',
      '  border-radius: 5px;',
      '  box-shadow: 0 3px 10px rgba(0,0,0,.14);',
      '  font: 800 11px/1.3 Consolas, Monaco, monospace;',
      '  white-space: nowrap;',
      '  pointer-events: none;',
      '}',
      '.hgi-label--selector {',
      '  color: #fff;',
      '  background: rgba(217,45,32,.97);',
      '  border-color: #fff;',
      '}',
      '.hgi-label--size {',
      '  color: #fff;',
      '  background: rgba(17,24,39,.95);',
      '  border-color: rgba(255,255,255,.4);',
      '}',
      '.hgi-label--summary {',
      '  min-width: 230px;',
      '  max-width: 340px;',
      '  color: #fff;',
      '  background: rgba(17,24,39,.95);',
      '  border-color: rgba(255,255,255,.35);',
      '  white-space: normal;',
      '  line-height: 1.5;',
      '}',
      '.hgi-hidden { display: none !important; }',
      '#hgi-control {',
      '  all: initial;',
      '  position: fixed;',
      '  right: 14px;',
      '  bottom: 14px;',
      '  z-index: 6;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 8px;',
      '  color: #fff;',
      '  background: rgba(17,24,39,.96);',
      '  border: 1px solid rgba(255,255,255,.24);',
      '  border-radius: 11px;',
      '  box-shadow: 0 10px 28px rgba(0,0,0,.24);',
      '  pointer-events: auto;',
      '  font-family: Arial, sans-serif;',
      '}',
      '#hgi-toggle {',
      '  all: initial;',
      '  display: inline-block;',
      '  padding: 9px 12px;',
      '  color: #fff;',
      '  background: #d92d20;',
      '  border-radius: 8px;',
      '  cursor: pointer;',
      '  font: 700 12px/1 Arial, sans-serif;',
      '}',
      '#hgi-toggle:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }',
      '#hgi-status {',
      '  color: #d0d5dd;',
      '  font: 700 11px/1.2 Consolas, Monaco, monospace;',
      '}',
      '#hgi-lock {',
      '  color: #fef3c7;',
      '  font: 700 11px/1.2 Consolas, Monaco, monospace;',
      '}',
      '.hgi-flash { animation: hgi-flash .45s ease; }',
      '@keyframes hgi-flash { 50% { opacity: .45; } }'
    ].join('\n');

    document.head.appendChild(style);
  }

  function Inspector(userConfig) {
    this.config = mergeConfig(DEFAULTS, userConfig || {});
    this.enabled = false;
    this.locked = false;
    this.currentElement = null;
    this.root = null;
    this.host = null;
    this.svg = null;
    this.control = null;
    this.toggleButton = null;
    this.statusNode = null;
    this.lockNode = null;
    this.labels = {};
    this.rafId = 0;

    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerLeave = this.onPointerLeave.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onViewportChange = this.onViewportChange.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.toggle = this.toggle.bind(this);

    this.init();
  }

  Inspector.prototype.init = function init() {
    this.root = document.querySelector(this.config.rootSelector) || document.body;
    injectStyle(this.config);
    this.createUi();

    window.addEventListener('resize', this.onViewportChange);
    window.addEventListener('scroll', this.onViewportChange, { passive: true });

    if (this.config.shortcut) {
      document.addEventListener('keydown', this.onKeyDown, true);
    }

    if (this.config.enabled) {
      this.enable();
    } else {
      this.disable();
    }
  };

  Inspector.prototype.createUi = function createUi() {
    var previous = document.getElementById(HOST_ID);
    if (previous) {
      previous.remove();
    }

    this.host = document.createElement('div');
    this.host.id = HOST_ID;
    this.host.setAttribute('data-hgi-ignore', 'true');

    this.svg = createSvgNode('svg', {
      id: 'hgi-svg',
      'aria-hidden': 'true'
    });

    this.host.appendChild(this.svg);

    var labelDefinitions = [
      ['selector', 'hgi-label hgi-label--selector hgi-hidden'],
      ['size', 'hgi-label hgi-label--size hgi-hidden'],
      ['summary', 'hgi-label hgi-label--summary hgi-hidden'],
      ['paddingTop', 'hgi-label hgi-hidden'],
      ['paddingRight', 'hgi-label hgi-hidden'],
      ['paddingBottom', 'hgi-label hgi-hidden'],
      ['paddingLeft', 'hgi-label hgi-hidden'],
      ['marginTop', 'hgi-label hgi-hidden'],
      ['marginRight', 'hgi-label hgi-hidden'],
      ['marginBottom', 'hgi-label hgi-hidden'],
      ['marginLeft', 'hgi-label hgi-hidden'],
      ['gapTop', 'hgi-label hgi-hidden'],
      ['gapRight', 'hgi-label hgi-hidden'],
      ['gapBottom', 'hgi-label hgi-hidden'],
      ['gapLeft', 'hgi-label hgi-hidden']
    ];

    labelDefinitions.forEach(function createLabel(definition) {
      var node = document.createElement('div');
      node.className = definition[1];
      node.setAttribute('data-hgi-ignore', 'true');
      this.host.appendChild(node);
      this.labels[definition[0]] = node;
    }, this);

    if (this.config.showControl) {
      this.control = document.createElement('div');
      this.control.id = 'hgi-control';
      this.control.setAttribute('data-hgi-ignore', 'true');

      this.statusNode = document.createElement('span');
      this.statusNode.id = 'hgi-status';

      this.lockNode = document.createElement('span');
      this.lockNode.id = 'hgi-lock';

      this.toggleButton = document.createElement('button');
      this.toggleButton.id = 'hgi-toggle';
      this.toggleButton.type = 'button';
      this.toggleButton.addEventListener('click', this.toggle);

      this.control.appendChild(this.statusNode);
      this.control.appendChild(this.lockNode);
      this.control.appendChild(this.toggleButton);
      this.host.appendChild(this.control);
    }

    document.body.appendChild(this.host);
  };

  Inspector.prototype.enable = function enable() {
    if (this.enabled) {
      return;
    }

    this.enabled = true;
    this.root.addEventListener('pointermove', this.onPointerMove, true);
    this.root.addEventListener('pointerleave', this.onPointerLeave, true);

    if (this.config.lockOnClick) {
      this.root.addEventListener('click', this.onClick, true);
    }

    this.updateControl();
  };

  Inspector.prototype.disable = function disable() {
    if (this.enabled) {
      this.root.removeEventListener('pointermove', this.onPointerMove, true);
      this.root.removeEventListener('pointerleave', this.onPointerLeave, true);
      this.root.removeEventListener('click', this.onClick, true);
    }

    this.enabled = false;
    this.locked = false;
    this.currentElement = null;
    this.clear();
    this.updateControl();
  };

  Inspector.prototype.toggle = function toggle() {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
  };

  Inspector.prototype.onKeyDown = function onKeyDown(event) {
    if (
      event.ctrlKey &&
      event.shiftKey &&
      String(event.key || '').toLowerCase() === String(this.config.shortcutKey).toLowerCase()
    ) {
      event.preventDefault();
      this.toggle();
    }
  };

  Inspector.prototype.onPointerMove = function onPointerMove(event) {
    if (!this.enabled || this.locked) {
      return;
    }

    var target = event.target;

    if (!this.isInspectable(target)) {
      return;
    }

    if (target !== this.currentElement) {
      this.currentElement = target;
      this.render(target);
    }
  };

  Inspector.prototype.onPointerLeave = function onPointerLeave() {
    if (!this.locked) {
      this.currentElement = null;
      this.clear();
    }
  };

  Inspector.prototype.onClick = function onClick(event) {
    if (!this.enabled) {
      return;
    }

    var target = event.target;

    if (target && target.closest && target.closest('#' + HOST_ID)) {
      return;
    }

    if (!this.isInspectable(target)) {
      return;
    }

    if (this.locked && target === this.currentElement) {
      this.locked = false;
      this.updateControl();
      return;
    }

    this.currentElement = target;
    this.locked = true;
    this.render(target);
    this.updateControl();
  };

  Inspector.prototype.onViewportChange = function onViewportChange() {
    var self = this;

    if (!this.enabled || !this.currentElement || this.rafId) {
      return;
    }

    this.rafId = window.requestAnimationFrame(function redraw() {
      self.rafId = 0;
      if (self.currentElement && document.documentElement.contains(self.currentElement)) {
        self.render(self.currentElement);
      }
    });
  };

  Inspector.prototype.isInspectable = function isInspectable(element) {
    if (!element || element.nodeType !== 1 || !this.root.contains(element)) {
      return false;
    }

    if (element.closest && element.closest('#' + HOST_ID)) {
      return false;
    }

    var tagName = element.tagName;
    if (['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'NOSCRIPT', 'BR'].indexOf(tagName) !== -1) {
      return false;
    }

    var style = window.getComputedStyle(element);
    var rect = element.getBoundingClientRect();

    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      toNumber(style.opacity || '1') !== 0 &&
      rect.width > 0 &&
      rect.height > 0
    );
  };

  Inspector.prototype.render = function render(element) {
    this.clear();

    if (!this.isInspectable(element)) {
      return;
    }

    var rect = element.getBoundingClientRect();
    var style = window.getComputedStyle(element);

    var values = {
      borderTop: toNumber(style.borderTopWidth),
      borderRight: toNumber(style.borderRightWidth),
      borderBottom: toNumber(style.borderBottomWidth),
      borderLeft: toNumber(style.borderLeftWidth),
      paddingTop: toNumber(style.paddingTop),
      paddingRight: toNumber(style.paddingRight),
      paddingBottom: toNumber(style.paddingBottom),
      paddingLeft: toNumber(style.paddingLeft),
      marginTop: toNumber(style.marginTop),
      marginRight: toNumber(style.marginRight),
      marginBottom: toNumber(style.marginBottom),
      marginLeft: toNumber(style.marginLeft)
    };

    var borderBox = {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height
    };

    var contentBox = {
      left: rect.left + values.borderLeft + values.paddingLeft,
      top: rect.top + values.borderTop + values.paddingTop,
      right: rect.right - values.borderRight - values.paddingRight,
      bottom: rect.bottom - values.borderBottom - values.paddingBottom
    };

    contentBox.width = Math.max(0, contentBox.right - contentBox.left);
    contentBox.height = Math.max(0, contentBox.bottom - contentBox.top);

    var marginBox = {
      left: rect.left - values.marginLeft,
      top: rect.top - values.marginTop,
      right: rect.right + values.marginRight,
      bottom: rect.bottom + values.marginBottom
    };

    if (this.config.showMargin) {
      this.drawRect(marginBox, this.config.colors.margin, '5 4', 'rgba(217,119,6,.04)');
    }

    this.drawRect(borderBox, this.config.colors.border, '', 'rgba(217,45,32,.04)');
    this.drawRect(contentBox, this.config.colors.content, '', 'rgba(37,99,235,.06)');

    if (this.config.showSize) {
      this.drawDimensionArrows(borderBox);
    }

    if (this.config.showPadding) {
      this.drawPaddingArrows(borderBox, contentBox, values);
    }

    if (this.config.showMargin) {
      this.drawMarginArrows(borderBox, marginBox, values);
    }

    if (this.config.showGap) {
      this.drawSiblingGapArrows(element, borderBox);
    }

    this.showMainLabels(element, borderBox, values);
  };

  Inspector.prototype.drawRect = function drawRect(box, stroke, dash, fill) {
    if (box.right <= box.left || box.bottom <= box.top) {
      return;
    }

    var rect = createSvgNode('rect', {
      x: box.left,
      y: box.top,
      width: box.right - box.left,
      height: box.bottom - box.top,
      fill: fill,
      stroke: stroke,
      'stroke-width': 2,
      'vector-effect': 'non-scaling-stroke'
    });

    if (dash) {
      rect.setAttribute('stroke-dasharray', dash);
    }

    this.svg.appendChild(rect);
  };

  Inspector.prototype.drawDimensionArrows = function drawDimensionArrows(box) {
    var widthY = box.top >= 34 ? box.top - 14 : box.top + 14;
    var widthTextY = box.top >= 34 ? widthY - 10 : widthY + 16;
    var heightX = box.right <= window.innerWidth - 55 ? box.right + 14 : box.right - 14;
    var heightTextX = box.right <= window.innerWidth - 55 ? heightX + 14 : heightX - 14;

    this.drawDoubleArrow(box.left, widthY, box.right, widthY, this.config.colors.content);
    this.drawSvgText(formatPx(box.width), box.left + box.width / 2, widthTextY, this.config.colors.content);

    this.drawDoubleArrow(heightX, box.top, heightX, box.bottom, this.config.colors.content);
    this.drawSvgText(formatPx(box.height), heightTextX, box.top + box.height / 2, this.config.colors.content, -90);
  };

  Inspector.prototype.drawPaddingArrows = function drawPaddingArrows(borderBox, contentBox, values) {
    var centerX = contentBox.left + contentBox.width / 2;
    var centerY = contentBox.top + contentBox.height / 2;
    var arrowColor = this.config.colors.arrow;

    if (values.paddingTop > 0) {
      var topX = clamp(centerX, borderBox.left + 18, borderBox.right - 18);
      this.drawDoubleArrow(topX, borderBox.top + values.borderTop, topX, contentBox.top, arrowColor);
      this.placeLabel(this.labels.paddingTop, 'P ' + formatPx(values.paddingTop), topX + 7, borderBox.top + values.borderTop + values.paddingTop / 2 - 10);
    }

    if (values.paddingBottom > 0) {
      var bottomX = clamp(centerX, borderBox.left + 18, borderBox.right - 18);
      this.drawDoubleArrow(bottomX, contentBox.bottom, bottomX, borderBox.bottom - values.borderBottom, arrowColor);
      this.placeLabel(this.labels.paddingBottom, 'P ' + formatPx(values.paddingBottom), bottomX + 7, contentBox.bottom + values.paddingBottom / 2 - 10);
    }

    if (values.paddingLeft > 0) {
      var leftY = clamp(centerY, borderBox.top + 18, borderBox.bottom - 18);
      this.drawDoubleArrow(borderBox.left + values.borderLeft, leftY, contentBox.left, leftY, arrowColor);
      this.placeLabel(this.labels.paddingLeft, 'P ' + formatPx(values.paddingLeft), borderBox.left + values.borderLeft + values.paddingLeft / 2 - 20, leftY - 24);
    }

    if (values.paddingRight > 0) {
      var rightY = clamp(centerY, borderBox.top + 18, borderBox.bottom - 18);
      this.drawDoubleArrow(contentBox.right, rightY, borderBox.right - values.borderRight, rightY, arrowColor);
      this.placeLabel(this.labels.paddingRight, 'P ' + formatPx(values.paddingRight), contentBox.right + values.paddingRight / 2 - 20, rightY - 24);
    }
  };

  Inspector.prototype.drawMarginArrows = function drawMarginArrows(borderBox, marginBox, values) {
    var centerX = borderBox.left + borderBox.width / 2;
    var centerY = borderBox.top + borderBox.height / 2;
    var marginColor = this.config.colors.margin;

    if (values.marginTop > 0) {
      this.drawDoubleArrow(centerX, marginBox.top, centerX, borderBox.top, marginColor);
      this.placeLabel(this.labels.marginTop, 'M ' + formatPx(values.marginTop), centerX + 7, marginBox.top + values.marginTop / 2 - 10);
    }

    if (values.marginBottom > 0) {
      this.drawDoubleArrow(centerX, borderBox.bottom, centerX, marginBox.bottom, marginColor);
      this.placeLabel(this.labels.marginBottom, 'M ' + formatPx(values.marginBottom), centerX + 7, borderBox.bottom + values.marginBottom / 2 - 10);
    }

    if (values.marginLeft > 0) {
      this.drawDoubleArrow(marginBox.left, centerY, borderBox.left, centerY, marginColor);
      this.placeLabel(this.labels.marginLeft, 'M ' + formatPx(values.marginLeft), marginBox.left + values.marginLeft / 2 - 20, centerY - 24);
    }

    if (values.marginRight > 0) {
      this.drawDoubleArrow(borderBox.right, centerY, marginBox.right, centerY, marginColor);
      this.placeLabel(this.labels.marginRight, 'M ' + formatPx(values.marginRight), borderBox.right + values.marginRight / 2 - 20, centerY - 24);
    }
  };

  Inspector.prototype.drawSiblingGapArrows = function drawSiblingGapArrows(element, selectedBox) {
    var parent = element.parentElement;
    if (!parent) {
      return;
    }

    var parentStyle = window.getComputedStyle(parent);
    var display = parentStyle.display;

    if (['grid', 'inline-grid', 'flex', 'inline-flex'].indexOf(display) === -1) {
      return;
    }

    var siblings = Array.prototype.slice.call(parent.children).filter(function filterSibling(sibling) {
      if (sibling === element || sibling.closest('#' + HOST_ID)) {
        return false;
      }

      var siblingStyle = window.getComputedStyle(sibling);
      var siblingRect = sibling.getBoundingClientRect();
      return siblingStyle.display !== 'none' && siblingStyle.visibility !== 'hidden' && siblingRect.width > 0 && siblingRect.height > 0;
    });

    var candidates = { left: [], right: [], top: [], bottom: [] };

    siblings.forEach(function collectCandidate(sibling) {
      var rect = sibling.getBoundingClientRect();
      var verticalOverlap = Math.min(selectedBox.bottom, rect.bottom) - Math.max(selectedBox.top, rect.top);
      var horizontalOverlap = Math.min(selectedBox.right, rect.right) - Math.max(selectedBox.left, rect.left);

      if (verticalOverlap > 0) {
        if (rect.right <= selectedBox.left) {
          candidates.left.push({ rect: rect, distance: selectedBox.left - rect.right });
        }
        if (rect.left >= selectedBox.right) {
          candidates.right.push({ rect: rect, distance: rect.left - selectedBox.right });
        }
      }

      if (horizontalOverlap > 0) {
        if (rect.bottom <= selectedBox.top) {
          candidates.top.push({ rect: rect, distance: selectedBox.top - rect.bottom });
        }
        if (rect.top >= selectedBox.bottom) {
          candidates.bottom.push({ rect: rect, distance: rect.top - selectedBox.bottom });
        }
      }
    });

    var nearest = {};
    Object.keys(candidates).forEach(function chooseNearest(direction) {
      nearest[direction] = candidates[direction].sort(function sortDistance(a, b) {
        return a.distance - b.distance;
      })[0] || null;
    });

    if (nearest.right) {
      var rightY = this.getSharedVerticalCenter(selectedBox, nearest.right.rect);
      this.drawGapArrow(selectedBox.right, rightY, nearest.right.rect.left, rightY, nearest.right.distance, this.labels.gapRight, 'horizontal');
    }

    if (nearest.left) {
      var leftY = this.getSharedVerticalCenter(selectedBox, nearest.left.rect);
      this.drawGapArrow(nearest.left.rect.right, leftY, selectedBox.left, leftY, nearest.left.distance, this.labels.gapLeft, 'horizontal');
    }

    if (nearest.bottom) {
      var bottomX = this.getSharedHorizontalCenter(selectedBox, nearest.bottom.rect);
      this.drawGapArrow(bottomX, selectedBox.bottom, bottomX, nearest.bottom.rect.top, nearest.bottom.distance, this.labels.gapBottom, 'vertical');
    }

    if (nearest.top) {
      var topX = this.getSharedHorizontalCenter(selectedBox, nearest.top.rect);
      this.drawGapArrow(topX, nearest.top.rect.bottom, topX, selectedBox.top, nearest.top.distance, this.labels.gapTop, 'vertical');
    }
  };

  Inspector.prototype.drawGapArrow = function drawGapArrow(x1, y1, x2, y2, distance, label, orientation) {
    var color = this.config.colors.gap;
    this.drawDoubleArrow(x1, y1, x2, y2, color);

    var centerX = (x1 + x2) / 2;
    var centerY = (y1 + y2) / 2;

    if (orientation === 'horizontal') {
      this.placeLabel(label, 'Gap ' + formatPx(distance), centerX - 32, centerY - 27);
    } else {
      this.placeLabel(label, 'Gap ' + formatPx(distance), centerX + 9, centerY - 10);
    }
  };

  Inspector.prototype.getSharedVerticalCenter = function getSharedVerticalCenter(first, second) {
    var overlapTop = Math.max(first.top, second.top);
    var overlapBottom = Math.min(first.bottom, second.bottom);
    return overlapTop + Math.max(0, overlapBottom - overlapTop) / 2;
  };

  Inspector.prototype.getSharedHorizontalCenter = function getSharedHorizontalCenter(first, second) {
    var overlapLeft = Math.max(first.left, second.left);
    var overlapRight = Math.min(first.right, second.right);
    return overlapLeft + Math.max(0, overlapRight - overlapLeft) / 2;
  };

  Inspector.prototype.showMainLabels = function showMainLabels(element, box, values) {
    this.placeLabel(this.labels.selector, getElementName(element), box.left, box.top >= 34 ? box.top - 32 : box.top + 5);

    if (this.config.showSize) {
      this.placeLabel(this.labels.size, Math.round(box.width) + ' × ' + Math.round(box.height) + 'px', box.left + 8, box.top + 8);
    }

    if (this.config.showSummary) {
      this.labels.summary.innerHTML = [
        '<strong>' + escapeHtml(getElementName(element)) + '</strong>',
        'Margin: ' + escapeHtml(compactBoxValues(values.marginTop, values.marginRight, values.marginBottom, values.marginLeft)),
        'Padding: ' + escapeHtml(compactBoxValues(values.paddingTop, values.paddingRight, values.paddingBottom, values.paddingLeft))
      ].join('<br>');

      this.labels.summary.classList.remove('hgi-hidden');

      var preferredLeft = box.right + 24;
      var summaryWidth = this.labels.summary.offsetWidth;
      var left = preferredLeft + summaryWidth <= window.innerWidth - 8
        ? preferredLeft
        : Math.max(8, box.left - summaryWidth - 24);
      var top = clamp(box.top, 8, window.innerHeight - this.labels.summary.offsetHeight - 8);

      this.labels.summary.style.left = left + 'px';
      this.labels.summary.style.top = top + 'px';
    }
  };

  Inspector.prototype.drawDoubleArrow = function drawDoubleArrow(x1, y1, x2, y2, color) {
    var line = createSvgNode('line', {
      x1: x1,
      y1: y1,
      x2: x2,
      y2: y2,
      stroke: color,
      'stroke-width': 1.7,
      'vector-effect': 'non-scaling-stroke'
    });

    this.svg.appendChild(line);
    this.drawArrowHead(x2, y2, x1, y1, color);
    this.drawArrowHead(x1, y1, x2, y2, color);
  };

  Inspector.prototype.drawArrowHead = function drawArrowHead(fromX, fromY, toX, toY, color) {
    var size = 7;
    var angle = Math.atan2(toY - fromY, toX - fromX);
    var xA = toX - size * Math.cos(angle - Math.PI / 6);
    var yA = toY - size * Math.sin(angle - Math.PI / 6);
    var xB = toX - size * Math.cos(angle + Math.PI / 6);
    var yB = toY - size * Math.sin(angle + Math.PI / 6);

    var path = createSvgNode('path', {
      d: 'M ' + toX + ' ' + toY + ' L ' + xA + ' ' + yA + ' M ' + toX + ' ' + toY + ' L ' + xB + ' ' + yB,
      fill: 'none',
      stroke: color,
      'stroke-width': 1.7,
      'vector-effect': 'non-scaling-stroke'
    });

    this.svg.appendChild(path);
  };

  Inspector.prototype.drawSvgText = function drawSvgText(text, x, y, color, rotation) {
    var node = createSvgNode('text', {
      x: x,
      y: y,
      fill: color,
      'font-family': 'Consolas, Monaco, monospace',
      'font-size': 12,
      'font-weight': 800,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle'
    });

    node.textContent = text;

    if (rotation) {
      node.setAttribute('transform', 'rotate(' + rotation + ' ' + x + ' ' + y + ')');
    }

    this.svg.appendChild(node);
  };

  Inspector.prototype.placeLabel = function placeLabel(node, text, left, top) {
    node.textContent = text;
    node.classList.remove('hgi-hidden');

    var safeLeft = clamp(left, 6, window.innerWidth - node.offsetWidth - 6);
    var safeTop = clamp(top, 6, window.innerHeight - node.offsetHeight - 6);

    node.style.left = safeLeft + 'px';
    node.style.top = safeTop + 'px';
  };

  Inspector.prototype.clear = function clear() {
    if (!this.svg) {
      return;
    }

    while (this.svg.firstChild) {
      this.svg.removeChild(this.svg.firstChild);
    }

    Object.keys(this.labels).forEach(function hideLabel(key) {
      this.labels[key].classList.add('hgi-hidden');
    }, this);
  };

  Inspector.prototype.updateControl = function updateControl() {
    if (!this.config.showControl || !this.control) {
      return;
    }

    this.toggleButton.textContent = this.enabled ? 'Turn Inspector Off' : 'Turn Inspector On';
    this.statusNode.textContent = this.enabled ? 'HTML Guide: ON' : 'HTML Guide: OFF';
    this.lockNode.textContent = this.locked ? 'LOCKED' : (this.config.lockOnClick ? 'Click to lock' : '');
  };

  Inspector.prototype.setConfig = function setConfig(nextConfig) {
    this.config = mergeConfig(this.config, nextConfig || {});
    injectStyle(this.config);

    if (nextConfig && Object.prototype.hasOwnProperty.call(nextConfig, 'rootSelector')) {
      this.disable();
      this.root = document.querySelector(this.config.rootSelector) || document.body;
      this.enable();
    }

    if (this.currentElement) {
      this.render(this.currentElement);
    }

    this.updateControl();
  };

  Inspector.prototype.inspect = function inspect(elementOrSelector, lock) {
    var element = typeof elementOrSelector === 'string'
      ? document.querySelector(elementOrSelector)
      : elementOrSelector;

    if (!this.isInspectable(element)) {
      throw new Error('HtmlGuideInspector: target element is not inspectable.');
    }

    this.currentElement = element;
    this.locked = lock !== false;
    this.render(element);
    this.updateControl();
  };

  Inspector.prototype.unlock = function unlock() {
    this.locked = false;
    this.updateControl();
  };

  Inspector.prototype.destroy = function destroy() {
    this.disable();

    window.removeEventListener('resize', this.onViewportChange);
    window.removeEventListener('scroll', this.onViewportChange);
    document.removeEventListener('keydown', this.onKeyDown, true);

    if (this.toggleButton) {
      this.toggleButton.removeEventListener('click', this.toggle);
    }

    if (this.host) {
      this.host.remove();
    }

    var style = document.getElementById(STYLE_ID);
    if (style) {
      style.remove();
    }

    if (window[INSTANCE_KEY] === this) {
      delete window[INSTANCE_KEY];
    }
  };

  var api = {
    version: '1.0.0',
    create: function create(config) {
      if (window[INSTANCE_KEY] && typeof window[INSTANCE_KEY].destroy === 'function') {
        window[INSTANCE_KEY].destroy();
      }

      window[INSTANCE_KEY] = new Inspector(config || window[CONFIG_NAME] || {});
      return window[INSTANCE_KEY];
    },
    getInstance: function getInstance() {
      return window[INSTANCE_KEY] || null;
    }
  };

  window[GLOBAL_NAME] = api;

  var startupConfig = window[CONFIG_NAME] || {};
  var resolvedConfig = mergeConfig(DEFAULTS, startupConfig);

  if (resolvedConfig.autoStart) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function startOnReady() {
        api.create(startupConfig);
      }, { once: true });
    } else {
      api.create(startupConfig);
    }
  }
})(window, document);
