# HTML Guide Inspector

A dependency-free, CDN-ready JavaScript inspector for visually understanding any website's HTML spacing.

It shows:

- element width and height
- content box
- padding
- border box
- margin
- grid/flex gap between neighbouring elements
- element selector
- click-to-lock selection
- on/off control and `Ctrl + Shift + S` shortcut

## 1. Local use

Place the file on your site:

```html
<script src="/assets/html-guide-inspector.min.js"></script>
```

## 2. Configure before loading

```html
<script>
  window.HTML_GUIDE_INSPECTOR_CONFIG = {
    autoStart: true,
    enabled: true,
    showControl: true,
    rootSelector: "body",
    lockOnClick: true,
    showMargin: true,
    showPadding: true,
    showSize: true,
    showGap: true
  };
</script>
<script src="/assets/html-guide-inspector.min.js"></script>
```

## 3. jsDelivr GitHub CDN

Upload `html-guide-inspector.min.js` to a public GitHub repository and create a release tag such as `v1.0.0`.

```html
<script src="https://cdn.jsdelivr.net/gh/YOUR_GITHUB_NAME/YOUR_REPOSITORY@v1.0.0/html-guide-inspector.min.js"></script>
```

## 4. npm CDN

After publishing an npm package:

```html
<script src="https://cdn.jsdelivr.net/npm/YOUR_PACKAGE@1.0.0/html-guide-inspector.min.js"></script>
```

or:

```html
<script src="https://unpkg.com/YOUR_PACKAGE@1.0.0/html-guide-inspector.min.js"></script>
```

## 5. JavaScript API

```js
const inspector = HtmlGuideInspector.getInstance();

inspector.enable();
inspector.disable();
inspector.toggle();
inspector.inspect(".product-card");
inspector.unlock();
inspector.setConfig({ showGap: false });
inspector.destroy();
```

Manual start:

```html
<script>
  window.HTML_GUIDE_INSPECTOR_CONFIG = { autoStart: false };
</script>
<script src="/assets/html-guide-inspector.min.js"></script>
<script>
  const inspector = HtmlGuideInspector.create({
    rootSelector: "#app",
    showControl: true
  });
</script>
```

## Important limitations

- It cannot inspect inside a cross-origin iframe.
- Closed Shadow DOM content cannot be inspected from the page.
- A strict Content Security Policy may block dynamically injected styles or third-party CDN scripts.
- Production sites should normally load it only for developers or behind a debug flag.
