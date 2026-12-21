import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = readFileSync('extension/content.js', 'utf8');
const menu = '<div id="top-level-buttons-computed"></div><div id="flexible-item-buttons"></div>';
const expanded = 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';
function setup(t, open = false) {
  const { window } = new JSDOM(`<html lang="en"><body>
    <ytd-watch-flexy video-id="one">
      <ytd-watch-metadata>
        <div id="menu">${menu}</div>
        <ytd-video-description-transcript-section-renderer><button></button></ytd-video-description-transcript-section-renderer>
      </ytd-watch-metadata>
      <ytd-engagement-panel-section-list-renderer visibility="${open ? expanded : 'HIDDEN'}">
        <div id="visibility-button"><button></button></div>
        <input>
        <transcript-segment-view-model><div>0:00</div><div>0 seconds</div><span>Hello
        there.</span></transcript-segment-view-model>
        <transcript-segment-view-model><div>0:05</div><span>Привет &amp; hola!</span></transcript-segment-view-model>
      </ytd-engagement-panel-section-list-renderer>
    </ytd-watch-flexy></body></html>`, { url: 'https://www.youtube.com/watch?v=one', runScripts: 'outside-only' });
  t.after(() => window.close());
  const doc = window.document;
  const $ = selector => doc.querySelector(selector);
  const panel = $('ytd-engagement-panel-section-list-renderer');
  const trigger = $('ytd-video-description-transcript-section-renderer button');
  trigger.onclick = () => panel.setAttribute('visibility', expanded);
  $('#visibility-button button').onclick = () => panel.setAttribute('visibility', 'HIDDEN');
  const writes = [];
  window.navigator.clipboard = { writeText: async text => { writes.push(text); } };
  window.HTMLElement.prototype.showPopover = window.HTMLElement.prototype.hidePopover = () => {};
  // Keep the trust check intact. Only the test harness can call the captured handler.
  let click;
  const add = window.EventTarget.prototype.addEventListener;
  window.EventTarget.prototype.addEventListener = function (type, handler, ...args) {
    if (this.id === 'cyt-copy' && type === 'click') click = () => handler({ isTrusted: true, stopPropagation() {} });
    return add.call(this, type, handler, ...args);
  };
  window.eval(source);
  return { $, panel, writes, click, trigger, window, doc };
}
const wait = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));

test('one click opens, copies all text once and closes the panel', async t => {
  const { $, writes, panel, click } = setup(t);
  assert.ok($('#top-level-buttons-computed + #cyt-copy + #flexible-item-buttons'));
  click();
  click();
  await wait(140);
  assert.deepEqual(writes, ['Hello there. Привет & hola!']);
  assert.equal(panel.getAttribute('visibility'), 'HIDDEN');
  assert.equal($('#cyt-status').textContent, 'Transcript copied');
});
test('keeps an existing panel open, preserves repeated speech and skips chapter titles', async t => {
  const { panel, click, writes } = setup(t, true);
  panel.innerHTML = '<h3>Chapter</h3>' + '<ytd-transcript-segment-renderer><div class="segment-text">Yes!</div></ytd-transcript-segment-renderer>'.repeat(2);
  click();
  await wait();
  assert.deepEqual(writes, ['Yes! Yes!']);
  assert.equal(panel.getAttribute('visibility'), expanded);
});
test('page scripts cannot initiate a copy', async t => {
  const { $, writes } = setup(t, true);
  $('#cyt-copy').click();
  await wait();
  assert.deepEqual(writes, []);
});
test('does not copy search results or overwrite the clipboard on failure', async t => {
  const { $, click, window } = setup(t, true);
  $('input').value = 'hello';
  click();
  assert.match($('#cyt-status').textContent, /Clear/);
  $('input').value = '';
  window.navigator.clipboard.writeText = async () => { throw Error('denied'); };
  click();
  await wait();
  assert.match($('#cyt-status').textContent, /Try again/);
});
test('missing transcript leaves clipboard untouched', async t => {
  const { $, trigger, click, writes } = setup(t);
  trigger.remove();
  click();
  await wait(1350);
  assert.deepEqual(writes, []);
  assert.equal($('#cyt-status').textContent, 'No transcript available');
});
test('remounts once and cancels pending work on YouTube navigation', async t => {
  const { $, doc, window, click, writes } = setup(t);
  $('#menu').innerHTML = menu;
  await wait();
  assert.equal(doc.querySelectorAll('#cyt-copy').length, 1);
  click();
  doc.dispatchEvent(new window.Event('yt-navigate-start'));
  window.history.pushState({}, '', '/');
  doc.dispatchEvent(new window.Event('yt-navigate-finish'));
  await wait(150);
  assert.equal($('#cyt-copy'), null);
  assert.deepEqual(writes, []);
});
