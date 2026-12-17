# 小诺角色分享馆

[浏览角色图鉴](https://chunai45.github.io/xiaonuo-gallery/) · [下载小诺桌面版](https://github.com/CHUNAI45/xiaonuo-studio-releases/releases/latest)

这里展示小诺角色创作室的 AI 肖像、面部提示词和虚构角色设定。访客可分享每个角色的独立网址，收藏只保存在自己的浏览器。公开版本由 CHUNAI45 维护。

## 维护图鉴

1. 登录仓库所有者账号，打开 [角色清单](characters.json)，点击铅笔图标。
2. 修改 name、role、story、category、age、gender、face 等字段，保留 JSON 的英文引号和逗号。保留已有 id，旧的分享链接就会继续生效。
3. 新增时先在 [images](images) 里上传可公开的肖像，再复制一个已有条目，填写唯一 id 和对应的图片路径，例如 images/xn25.jpg。建议使用正方形图片，文件名只用英文字母、数字、短横线或下划线。
4. 提交到 main，等 Pages 构建完成后刷新网站。删除条目时保留有效的 JSON 数组。公开 Git 历史会保留之前提交的版本，请勿上传私人资料。

本仓库仅包含公开展览素材和展示页。桌面端工程与正式词库单独管理。

## 网页发布台

进入 [馆主管理](https://chunai45.github.io/xiaonuo-gallery/studio.html)，上传图片，粘贴手稿，核对展示内容。仅 CHUNAI45 可用限此仓库的 GitHub 细粒度令牌提交。新作品会显示在图鉴顶部。下架不会清除 Git 历史。
