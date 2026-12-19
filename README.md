# 数字农田 · 认识农业

[打开农业小课堂](https://liangle0709le.github.io/Vegetation/)

- [作物图鉴](https://liangle0709le.github.io/Vegetation/atlas.html)　看 50 种作物的实拍，拖动生育期滑轨，放大三维模型辨认部位。
- [农业设施](https://liangle0709le.github.io/Vegetation/facilities.html)　拆解 14 种设施，看看温室怎样保温、花盆怎样吸水。
- [病虫害](https://liangle0709le.github.io/Vegetation/#health)　对比叶片和果实，辨认病斑、害虫和天敌。观察记录保存在当前浏览器。

## 本地运行

使用 Node.js 22 或更高版本。运行 `npm ci` 安装依赖，`npm run build` 生成网站，`npm run classroom` 生成离线课堂。请使用空输出目录，以免混入旧版页面。打开 `classroom/School.html` 即可离线使用。

安装 Playwright Chromium 后，运行 `node tests/intro.mjs` 检查电脑和手机布局、教程和各页面入口。可通过环境变量 `BROWSER_CHANNEL=msedge` 使用 Edge。

## 历史版本

此前的四田、专题和实验资料保留在版本历史中，当前学生网站只发布上述三个板块。旧版构建和测试说明以对应版本为准。
