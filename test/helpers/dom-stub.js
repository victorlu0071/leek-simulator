/* LeekSim 测试用最小 DOM stub（零依赖，仅供 node 测试 require，不进浏览器运行时）
 *
 * 用法：var createDocument = require('./helpers/dom-stub.js').createDocument;
 *       globalThis.document = createDocument();  // 必须在 require UI 源码之前安装
 *
 * 关键保真点（与浏览器语义对齐，缺一即产生假阳性）：
 *   1. textContent setter：赋值即清空 children 再置文本（否则重渲染测试假阳性）；
 *      getter 递归聚合子树文本。
 *   2. element 的 id setter：注册到 document 级 id map，支撑 getElementById。
 *   3. addEventListener / dispatchEvent：listener map 同步调用；
 *      node ≥ 15 有全局 Event，测试侧 new Event('change') 写法与浏览器一致。
 *   4. querySelector / querySelectorAll 只实现 #id / .class / tag 三种简单后代选择
 *      （递归遍历 children）——测试断言禁止写复合选择器（如 '#a .b'），
 *      需要先 getElementById 拿容器再在其上查 .class。
 *
 * 故意不实现：innerHTML、classList、dataset、style、removeChild。
 * 实现代码若误用会直接抛 TypeError，等于白送一道红线检查（头注释提及不算赋值形态）。
 */
'use strict';

function createDocument() {
  var idMap = {};
  var docListeners = {};

  function matches(el, selector) {
    if (selector.charAt(0) === '#') {
      return el.id === selector.slice(1);
    }
    if (selector.charAt(0) === '.') {
      return (' ' + el.className + ' ').indexOf(' ' + selector.slice(1) + ' ') !== -1;
    }
    return el.tagName === selector.toUpperCase();
  }

  function queryAll(rootEl, selector) {
    var out = [];
    (function walk(node) {
      for (var i = 0; i < node.children.length; i++) {
        var child = node.children[i];
        if (matches(child, selector)) {
          out.push(child);
        }
        walk(child);
      }
    })(rootEl);
    return out;
  }

  function makeElement(tag) {
    var el = {
      tagName: String(tag).toUpperCase(),
      className: '',
      value: undefined,
      type: undefined,
      children: [],
      parentNode: null,
      _attrs: {},
      _listeners: {},
      _text: '',
      _id: ''
    };

    Object.defineProperty(el, 'id', {
      get: function () { return el._id; },
      set: function (v) {
        if (el._id) {
          delete idMap[el._id];
        }
        el._id = String(v);
        if (el._id) {
          idMap[el._id] = el; // 保真点 2：id 注册到 document 级 map
        }
      }
    });

    Object.defineProperty(el, 'textContent', {
      get: function () {
        var out = el._text;
        for (var i = 0; i < el.children.length; i++) {
          out += el.children[i].textContent; // 递归聚合子树文本
        }
        return out;
      },
      set: function (v) {
        for (var i = 0; i < el.children.length; i++) {
          el.children[i].parentNode = null; // 保真点 1：赋值即清空 children
        }
        el.children = [];
        el._text = String(v);
      }
    });

    el.setAttribute = function (name, value) { el._attrs[name] = String(value); };
    el.getAttribute = function (name) {
      return Object.prototype.hasOwnProperty.call(el._attrs, name) ? el._attrs[name] : null;
    };

    el.appendChild = function (child) {
      child.parentNode = el;
      el.children.push(child);
      return child;
    };

    el.addEventListener = function (type, fn) {
      (el._listeners[type] = el._listeners[type] || []).push(fn);
    };
    el.dispatchEvent = function (event) {
      var list = el._listeners[event.type] || []; // 保真点 3：同步调用，无冒泡
      for (var i = 0; i < list.length; i++) {
        list[i].call(el, event);
      }
      return true;
    };

    el.querySelectorAll = function (selector) { return queryAll(el, selector); };
    el.querySelector = function (selector) {
      var r = queryAll(el, selector);
      return r.length ? r[0] : null;
    };

    return el;
  }

  var doc = {
    // document 级查询的根：测试把挂载点 appendChild 到 body 后即可用
    body: makeElement('body'),
    createElement: makeElement,
    getElementById: function (id) { return idMap[id] || null; },
    addEventListener: function (type, fn) {
      (docListeners[type] = docListeners[type] || []).push(fn);
    },
    querySelectorAll: function (selector) { return queryAll(doc.body, selector); },
    querySelector: function (selector) {
      var r = queryAll(doc.body, selector);
      return r.length ? r[0] : null;
    },
    // DOMContentLoaded 回调存起来，由测试手动触发（测试可控）
    _fireDOMContentLoaded: function () {
      var list = docListeners['DOMContentLoaded'] || [];
      for (var i = 0; i < list.length; i++) {
        list[i].call(doc);
      }
    }
  };

  return doc;
}

module.exports = { createDocument: createDocument };
