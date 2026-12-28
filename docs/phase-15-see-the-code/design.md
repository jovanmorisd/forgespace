# Phase 15: Design

## Who talks to whom

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as GitHub
    participant S as ForgeSpace
    participant D as Database
    B->>G: list of files of asha/tool-library?
    G-->>B: version and all file names
    B->>S: save "asha/tool-library"
    S->>D: a row in project_repos (only for your own project)
    B->>G: app/page.tsx in exactly this version?
    G-->>B: the text
    Note over S: never sees the code
```

## Decisions

| Question | Answer | Why |
|---|---|---|
| Who asks GitHub? | The browser | GitHub allows 60 requests an hour for each internet connection. On our server, all users together would share them |
| Save the code? | No, only the link | It would fill our free database, and it would be old after the next push |
| One repo or several? | Several | Many projects have one repo for the website and one for the app. The owner asked for it after trying the first version |
| Private repos? | Later | They need a secret key for each user, and that needs much more care |
| A ready-made highlighter? | No, about 75 lines of our own | The good ones are hundreds of kilobytes. Colours that are right most of the time are enough here |
| One page for each file? | One page, the file is in the address | Opening a file feels instant, and Back still works |
| Check the link before saving? | Yes | A typo shows up at once, and not on the next visit |

## When something doesn't work

| What | What you see |
|---|---|
| No internet, GitHub is down, too many requests | A sentence that says what to do, and "Try again" |
| Reading the list again fails | The message, and the old list stays |
| The repo was deleted or made private | The message, and you can remove it |
| GitHub doesn't answer | After 20 seconds a message, not endless waiting |
| A file in the address doesn't exist anymore | "There is no file called …" |
| A huge or strange file | "Too long to show here" or "isn't text", with a link to GitHub |
| GitHub lists only a part (extremely big projects) | A note says so |

## Safety

| Question | Answer |
|---|---|
| Can somebody else see which project I connected? | No. The rules of the database (RLS) cover the new table, and the isolation test tries to break them |
| Can a file on GitHub attack me? | It's only shown as text. No HTML, no pictures. A file made to freeze the page is slow for a second at most |
| Did our security rules get looser? | A little. Pages may now also contact `api.github.com` and `raw.githubusercontent.com`. All other addresses are still blocked |
| What does GitHub learn? | Your IP address and which files you open, like on github.com. It doesn't get your ForgeSpace account. The Privacy page says so |

## Cost

Nothing. GitHub's API is free, and the files don't go through Vercel or Supabase.
