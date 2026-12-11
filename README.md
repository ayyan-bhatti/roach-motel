# Roach Motel

**Check in is easy. Try leaving.** A playable museum of the tricks companies use to stop you cancelling, plus tools that help you cancel for real.

## Run it

```
npm start        # http://localhost:4103
npm test
```

Needs Node 22.13 or newer. No dependencies, no API keys. On Windows you can double-click `start.bat`.

## What's inside

- **Six rooms**, each a real dark pattern you have to beat: confirmshaming, obstruction, trick wording, the roach motel, nagging and sludge. Every room ends with how to beat it in real life. The site's own exit button always works.
- **Cancellation letters** that cite the right consumer law for the US, UK or EU, including the 14-day withdrawal right when it applies.
- **Wake-up calls:** a calendar reminder two days before a free trial ends.
- **A guest book** timed by the server (`server/stay.js`). Rooms must be done in order, and time between rooms doesn't count.

## Limits

Letters aren't legal advice. Current guests are held in memory, so a restart ends games in progress. Finished times are kept in SQLite.

## Design

60% motel pink, 30% oxblood, 10% pool turquoise. Inside the rooms, turquoise marks the thing they want you to press.
