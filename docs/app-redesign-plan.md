# Signed-in app: comparison with Buffer and redesign

Reviewed on 25 December 2026 by signing in to Buffer and looking at every main page. We follow how
Buffer organises its pages and features. Colours, drawings, wording and code are our own.

## How Buffer is built

- **Shell.** A 240 px sidebar on a darker ground, with the page in one rounded, bordered panel beside it.
  The sidebar holds one big New button, five places (Home, Create, Publish, Community, Insights),
  the connected channels, and the account at the bottom.
- **Page header.** Icon, title, view switch and one main button. A second row has tabs with counts on
  the left and filters on the right. Every page uses the same two rows, so nothing has to be relearned.
- **Composer.** A dialog that opens over any page, never a page of its own.

## Page by page

| Buffer | What it does | We had | We build |
|---|---|---|---|
| Home | Greeting, streak, posting goal, weekly pulse, next days with free slots | Three counters and an activity list | Greeting, streak and goal from real posts, next days with free slots, results, activity |
| Create: Ideas | Board with columns | Board | Same board inside the new header and theme |
| Create: Templates | Example posts to start from | Nothing | Own template library, filled in by AI for the creator's topic |
| Create: Feeds | RSS reader | Nothing | Not built yet |
| Publish: list | Queue, Drafts, Sent, grouped by day with free slots | One history list | Queue, Drafts, Sent, Needs a look, grouped by day with suggested slots |
| Publish: calendar | Week and month, drag to move | Month only | Week and month, drag to move, drafts shown |
| Composer | Dialog, channels on top, previews on the right, Save draft | Full page, no drafts | Dialog from anywhere, drafts, editing of scheduled posts, AI tools, a version per channel |
| Community | Comments inbox | Nothing | Not built yet |
| Insights | Ranges, channels, totals, top posts | Seven days on the dashboard | Own page with ranges, channel filter and daily chart |
| Settings | Profile, channels, tags and more | Change password | Creator profile, posting goal, look, password |

## Creator answers

New accounts (email or Google) are asked what they make, for whom, on which channels, in what voice and
how often. The answers are stored on the user, can be edited in Settings, and are added to every AI
request. Existing accounts are not interrupted: Home offers the questions instead.

## AI

- Every configured model (Gemini 1.5 and 2.0) had been retired, so each AI button returned canned
  text. Requests now go to the current models, and a failure is shown as a failure.
- New: one version per channel, rewrite tools in the composer, a week of posts from the creator
  profile, and templates written for the creator's own topic.

## Publishing through Zernio

| Problem | Fix |
|---|---|
| A retry after a timeout could post twice | One request id per post, our post id in the Zernio metadata, and a check for an existing Zernio post before sending again |
| Videos still processing were marked as published | The post stays "publishing" and is checked every minute until each network gives a final answer |
| One slow video held up every other post | Up to four posts are sent at the same time, and each call has a time limit |
| Channels that were not connected were skipped silently | They are reported as failed on that channel |
| Real Zernio errors were not recognised, so server errors were not retried by status | The status code is read from the Zernio error |
| A problem with our own API key disconnected every user's account | Only errors about the social account disconnect it |
| Links to published posts were lost except for YouTube | Saved for every network |
| Files uploaded one after another, and a broken upload started again from zero | Three at a time, large videos in 20 MB parts, and only a failed part is sent again |
