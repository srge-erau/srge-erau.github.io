# How to edit the SRGE Lab website

Everything below can be done on github.com. The site updates a minute or two after you commit.

**Do not edit `index.html` by hand.** It is generated, and the next rebuild overwrites it.

## Team and robot pictures

## Replace a picture
1. Open `assets/team/` (people) or `assets/robots/` (robots).
2. **Add file -> Upload files**, and upload the new picture with the **same file name** as the old one.

## Add a person or robot, or use a new file name
1. Upload the picture to `assets/team/` or `assets/robots/`.
2. Open `data/team.json` or `data/robots.json`, press the pencil, and copy an existing entry.
3. Set `"photo"` to the path, for example `"assets/team/jane_doe.jpg"`. File names are case-sensitive.
4. Leave `"photo": ""` to show initials instead.

Fields used on the Team page:
- `"focus"`: the short line on the card. `"fullBio"`: the longer text on the profile page.
- `"areas"`: which filter buttons include the person. Use any of `walking`, `surface`, `arms`, `space`.
- `"awards"`: a list of short lines, for example `["NSF Graduate Research Fellow"]`.
- `"role"`: must start with `Graduate` or `Undergraduate`, so the person lands in the right group.

Alumni are listed in `data/alumni.json`. Each can have a `"currentPosition"`, a `"photo"` and a `"linkedin"` address. Add `"group": "former"` to list someone under Former members instead. Former members show their name only.

Square pictures of about 800 x 800 work best for people; 1200 px wide is plenty for robots.
Avoid spaces in file names.

## News, awards and grants

Edit `data/news.json` and copy an entry. `"category"` set to `Award` or `Grant` also lists it on that page.
Keep the newest item first. Pictures go in `assets/news/`.
Instead of a picture you can list names from the Team page, `"people": ["Akash Joseph", "Chloe Arnold"]`, and their portraits are shown.
For a diagram from a paper, add `"figure": true` next to `"image"` so all of it is shown, and credit it in `"image_caption"`. An optional close-up for the list goes in `"thumb"`.
For a logo, add `"logo": true` next to `"image"` so it is not cropped. Check that the organization allows its logo to be used.

## Lab photos (gallery)

1. Upload the picture to `assets/gallery/` (JPG, about 1400 px on the long side).
2. Add `{ "file": "assets/gallery/your-photo.jpg", "title": "Short description" }` to `data/gallery.json`.

The home page shows three photos at a time from a selected set: the `HOME_PHOTOS` list in `index.html`.
To add one of your photos to it, add `photo-` plus the file name without its ending (for example `photo-your-photo`).
Landscape pictures work best there. To remove a photo from the gallery, delete its entry.
Photos straight from a phone can carry the location where they were taken; remove it before uploading.

## Research emblems and publications

- Emblems shown on the research pages: `assets/emblems/` (a `-dark` and a `-light` file for each area). Replace a file, keeping its name.
- Publications: edit `data/papers.json`. The site reads it on every visit. Give each new paper its own `"id"`, one higher than the largest already used, and never change an existing one. `"type"` is `Journal`, `Conference` or `Preprint`, and `"month"` (a number) sets the order within a year. Optional links: `"openVersion"`, `"code"`, `"conferenceRecord"`, `"correction"`.

## Needs a rebuild

These are built into the page, so editing a file on GitHub does not change them: research areas
(`data/research_areas.json`), the home page sections, the projects
list, and the design. Ask whoever maintains the site's source to rebuild it.

## Research topic pages

The text, picture, people, papers and projects of each topic are in `RESEARCH_INFO` in `index.html`.
People are names from the Team page, papers are ids from `data/papers.json`, projects are repository names.

## How the published pages are made
Every page has its own address, for example `/team/akash-joseph/`. Each time `main` changes, GitHub runs `tools/build-pages.mjs`, which makes one file per page from `index.html` and `data/*.json`. Nothing in `_site` is edited by hand.

- People, papers and news you add in `data/` get their own page and join the list for search engines automatically.
- Page titles and descriptions for search results are in `PAGE_INFO` and `pageInfo()` in `index.html`.
- If you rebuild `index.html` from other sources, start from the version on GitHub, or these changes are lost. The build stops, and the website stays as it was, if a page or link is broken.
- To try it on your computer (needs Node and Google Chrome): `cd tools && npm ci && npm run build`, then `npx serve ../_site`.

## The Space Robotics guide
The text of `/space-robotics/` is near `GUIDE_DATE` in `index.html`: `ROBOT_TYPES`, `ROBOT_HISTORY`, `ROBOT_CHALLENGES` and `GUIDE_QUESTIONS` are plain lists. Give every new fact a source link, and change `GUIDE_DATE` when the content changes. The "What is next" section names planned launch dates, so check it every few months.

## More than one photo in a news story
Add `"more_images": [{"src": "assets/news/photo.jpg", "alt": "...", "caption": "...", "w": 1400, "h": 900}]` to the story in `data/news.json`. These photos show under the text. `"image"` stays the main photo, and `"thumb"` is an optional smaller crop for the news list.

## A longer text in a news story
Add `"text": "..."` to the story in `data/news.json`. The story's own page then shows this text in place of the short `"summary"`. Lists and search engines still use the summary. Put `\n\n` between paragraphs.

## LinkedIn posts on the News page
Open `data/linkedin.json` and add the link of the post in quotes, with a comma between links. To get the link on LinkedIn: the three dots on the post, then "Copy link to post". The order in the file does not matter: the newest post shows first, and visitors reach older posts with the arrows. Only public posts show. To take a post off the site, delete its line.

## Links between pages
The site links papers, people, news stories, projects and research topics to each other by itself. Nothing is typed by hand. It works from what is already in the data:

- A paper links to its authors when the author is in `knownAuthors` in `index.html` (for example `'Julia Cortese':'J. Cortese'`). Add a line there for a new student author.
- A paper, a person or a project belongs to a research topic when it is listed for that topic in `RESEARCH_INFO` in `index.html`.
- A news story links to a paper or project when one of its links points to that paper or repository. It links to a team member who is in its `"people"` list or whose full name is in its text.
- The lab director is not listed as an author or related person when he would be the only one shown.
- To put a news story on a research topic page when it has no paper yet, add `"topics": ["topic-id"]` to the story. The topic id is the last part of the topic page address, for example `satellite-servicing`.

## The abstract of a paper
Add `"abstract": "..."` to the paper in `data/papers.json`, with the abstract as published. The paper page shows it under the summary. The page also carries the hidden tags that Google Scholar and reference managers read, and a "Copy BibTeX" button; both are made from the paper's title, authors, venue, year and link, so nothing else needs typing.

## Robot specifications
In `data/robots.json` a robot can have `"specs"`, a list of rows shown on the Facilities page. Each row is a label followed by one or more lines, for example `["Top speed", "3.7 m/s", "Go2-W: 2.5 m/s"]`. `"specsFrom"` lists where the numbers come from, as `["name", "link"]` pairs. Use the maker's published figures and keep the link, so a visitor can check them.
