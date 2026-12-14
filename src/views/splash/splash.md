# 启动页

从默认入口启动时，`App` 先显示 `SplashView`。点按画面或等待 1.45 秒即可通过 `onFinish` 进入大厅。组件卸载时取消计时器。系统开启减少动态效果时直接进入大厅。

Android 的系统启动图标和应用内标志都取自 `docs/media/billiard-hex-mark-card-table.png`。桌面图标前景在 1024 像素的透明画布上居中放置原图，再缩放至 432 像素。Android 12 起由 `values-v31/themes.xml` 指定系统启动画面。
