# 公開チェックリスト

## 判定と承認範囲

フェーズ8の品質判定は **CONDITIONAL PASS**。フェーズ9では公開用の文書・画像とローカル検証を整備する。承認後にGit管理対象と差分を確認し、許可された公開範囲でGitHub・配信環境を設定する。

### 最終確認（2026年12月7日、日本時間）

- `npm run typecheck`、`npm run test`（10ファイル・139件合格）、`npm run build` は成功。ローカル検証用コピーのテストまで検出されたため、Vitestの対象を `tests/**/*.test.ts` に限定して再実行した。
- Chromeの本番プレビューで初期表示、両プリセット、入力とKPI・グラフの更新、診断・改善提案、再読み込み後の復元、コピー、BOM付きCSV、PC・モバイルの表示を再確認。コンソールエラーは0件。
- 架空の現場記録プリセットで公開画像5枚を再取得し、READMEの相対パスとChromeでの画像読み込みを確認。実アカウント情報やローカルパスを含まないアプリ領域を使用した。GitHub上でのREADME表示は公開後に確認する。
- `.gitignore` を使った公開候補の列挙では、ロックファイル、README用画像、検証文書が含まれ、依存関係、環境ファイル、ビルド出力、ログ、一時ファイル、ブラウザ検証成果物は候補から除外された。候補内のテキストをパターン検索し、鍵・トークン・メールアドレス・個人用の絶対パスに該当する記載は検出されなかった。
- `git --version` は `2.54.0.windows.1`。`git rev-parse --show-toplevel`、`git status`、`git remote -v` はいずれもGit管理下ではない旨を返した。直近の親からドライブのルートまで `.git` がないことを確認。ブランチ・履歴・ステージ・リモートは管理開始後にレビューする。

## 公開前チェック

- [x] READMEに開発背景、機能、構成、設計、計算・診断、セットアップ、検証と注意事項を記載
- [x] 架空プリセットの実画面5点を `docs/images/` に追加し、READMEから相対参照
- [x] HTMLに日本語の説明、タイトルとOGPテキストを整備
- [x] クリーンな検証用コピーで `npm ci`、型チェック、Vitest **139件**、ビルドを確認
- [x] 本番プレビューの初期表示、両プリセット、入力、KPI、グラフ、診断、提案、保存、コピー、CSV、レスポンシブを確認
- [x] `npm audit` 結果、入力の扱い、CSV、フォント通信を確認
- [x] ソースと公開候補画像の機密情報・ローカルパス確認、生成物を除外する `.gitignore` の整備
- [x] GitHubの候補名・説明文・Topics、Cloudflare Pagesの設定案を文書化
- [x] フェーズ8で未実施だった6件と公開判断への影響を整理
- [ ] 本番公開範囲、未確認環境、ライセンス方針の最終承認
- [ ] Gitの管理対象・コミット履歴と公開前差分をレビュー
- [ ] GitHubリポジトリの新規作成、公開設定の決定、プッシュ
- [ ] Cloudflare Pagesとの接続、実環境でのビルド・デプロイ
- [ ] 実際の公開URLを決定し、OGP画像の公開パスと `og:image` を設定。必要に応じて `og:url` を追記

## フェーズ8の未実施項目

元のテスト結果を維持し、フェーズ9の整理作業を各テストの合格には算入しない。

| ID・未実施項目 | 理由 | 影響と対応 |
|---|---|---|
| M22 Firefox | ローカルに利用可能なFirefoxを確認できなかった | 入力・Canvas・クリップボード・CSVの差異は未確認。Firefoxをサポート対象とする場合に実ブラウザで検証する。 |
| M23 Safari | Windows環境で検証対象のSafariを利用できなかった | WebKitでの保存と出力は未確認。Safariをサポート対象とする場合にmacOS・iOS環境で検証する。 |
| M24 Lighthouse | フェーズ8はDevToolsでのタイミング計測を実施した | Lighthouseスコアは未取得。公表する場合は公開候補URLで条件と併せて計測する。 |
| M25 スクリーンリーダー・WCAG全項目 | キーボード・AXツリー・一部基準を確認した | 完全準拠は主張できない。対象支援技術を決め、読み上げ順やフォーム通知を検証する。 |
| M26 Git管理対象・履歴 | プロジェクトと親フォルダにGitリポジトリを確認できなかった | 公開直前の必須確認。Git管理を開始した後、ステージ済みファイルと履歴を確認してからプッシュする。 |
| M27 スマートフォン実機 | Chromeの画面幅・入力エミュレーションで検証した | ソフトウェアキーボードや実機タッチ動作は未確認。利用可能なiOS・Android端末で確認する。 |

未確認項目は公開準備を止める既知の重大不具合ではない。公開対象環境と、未確認であることを許容する範囲を最終承認時に決める。

## GitHub公開準備

| 設定 | 候補 |
|---|---|
| リポジトリ名 | `business-roi-simulator` |
| 説明文 | A web-based ROI simulator for business process improvement and digital transformation initiatives. |
| Topics | `vue`, `typescript`, `vite`, `roi-calculator`, `digital-transformation`, `business-process-improvement`, `data-visualization`, `chartjs`, `vitest`, `portfolio` |
| ライセンス | 未決定。ユーザー承認を得て決める。 |

承認後、`package.json` のあるディレクトリをGit管理の起点にする。ソース、テスト、設定、`package-lock.json`、README、`docs/`を公開候補とし、`git status --short`、`git diff --cached --stat`、`git diff --cached`で対象を点検する。履歴が存在する場合は `git log` とリモート設定も確認する。内側のプロジェクトフォルダの外にある同名のロックファイルは公開対象に含めない。

公開不要の検証画像、依存関係、ビルド出力、カバレッジ、環境変数ファイル、一時ファイル・ログは除外する。未使用の初期テンプレートと専用画像は削除済み。VS Code向けのVue拡張推奨設定は開発用として含める。対象とライセンスを確認してから、承認された公開設定でGitHubリポジトリを作成し、リモートを登録して承認されたブランチをプッシュする。

## Cloudflare Pages設定案

| 項目 | 値 |
|---|---|
| プロジェクト名 | `business-roi-simulator` |
| フレームワーク | Vue / Vite |
| 本番ブランチ | `main` を候補とし、実レポジトリに合わせて確定 |
| ルートディレクトリ | `package.json` がある場所。プロジェクト直下をリポジトリにした場合は既定のルート |
| ビルドコマンド | `npm run build` |
| 出力ディレクトリ | `dist` |
| Node.js | ローカル確認済みの `26.13.1` を `NODE_VERSION` としてビルド環境に設定し、初回ビルドログで確認 |
| 環境変数・シークレット | アプリ用は不要。上記の `NODE_VERSION` はビルド環境の指定 |

公開が承認された後に、Cloudflareの **Workers & Pages** でPagesプロジェクトを作成し、GitHubリポジトリを接続してこの設定を入力する。実際の公開URL確定後、承認済みの公開画像を配信対象に置き、そのHTTPS URLでOGPを設定する。ドキュメント用画像は `dist` に自動コピーされないので、OGP用に配信する画像は公開時に明示的に用意する。 [Pagesのビルド設定](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [ビルド環境のバージョン](https://developers.cloudflare.com/pages/configuration/build-image/) · [Git連携](https://developers.cloudflare.com/pages/get-started/git-integration/)

## 公開後の確認

- [ ] 公開HTTPS URLでHTML・CSS・JS・faviconが取得でき、コンソールエラーがない
- [ ] PC・スマートフォンで初期表示、両プリセット、KPI・グラフと診断が動作する
- [ ] 公開オリジンでLocalStorageの自動保存・再読み込み後の復元が動作する
- [ ] Clipboard API、CSVダウンロード、暫定結果の出力制御を確認する
- [ ] 実際のOGPプレビュー、Google Fontsの通信、公開環境のレスポンスヘッダーを確認する
- [ ] GitHubのREADMEから5枚の画像と2つのテスト文書を開ける
