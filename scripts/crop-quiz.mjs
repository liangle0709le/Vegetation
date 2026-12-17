import {writeFile} from 'node:fs/promises';
import {markup,startQuiz} from '../src/atlas/quizUI.js';
import {cards} from '../src/atlas/quizCards.js';
if(!process.argv[2])throw Error('Specify output HTML');
await writeFile(process.argv[2],`<!DOCTYPE html>
<html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>田间辨一辨 · 数字农田</title>
${markup}
<script>(${startQuiz.toString()})(document,${JSON.stringify(cards).replaceAll('<','\\u003c')});</script></html>`);
