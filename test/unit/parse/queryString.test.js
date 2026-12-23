const test = require('ava')
const isolate = require('helper/isolate')
const [queryString, { queryItem }] = isolate(test, 'parse/queryString', {
  queryItem: 'parse/queryItem',
})

function makeSpec() {
  return new Map()
}

function makeState() {
  return {
    variable: false,
  }
}

test.serial('empty', t => {
  queryString([], '', makeSpec(), makeState())
  t.true(queryItem.notCalled)
})

test.serial('1', t => {
  queryString([{}], '', makeSpec(), makeState())
  t.true(queryItem.calledOnce)
})

test.serial('3', t => {
  queryString([{}, {}, {}], '', makeSpec(), makeState())
  t.true(queryItem.calledThrice)
})

test.serial('in request', t => {
  queryString(
    [
      { name: '__test__', value: '1' },
      { name: 'param', value: true },
    ],
    'https://test.k6.io?param=true',
    makeSpec(),
    makeState()
  )
  t.true(queryItem.calledOnce)
})

test.serial('invalid request url', t => {
  queryString(
    [
      { name: '__test__', value: '1' },
      { name: 'param', value: true },
    ],
    '${protocol}test.k6.io?param=true',
    makeSpec(),
    makeState()
  )
  t.true(queryItem.calledOnce)
})

test.serial('plus-encoded space already in request', t => {
  queryString(
    [{ name: 'foo', value: 'bar+baz.pdf' }],
    'http://api.example.com?foo=bar+baz.pdf',
    makeSpec()
  )
  t.true(queryItem.notCalled)
})

test.serial('encoded literal plus already in request', t => {
  queryString(
    [{ name: 'foo', value: 'bar%2Bbaz' }],
    'http://api.example.com?foo=bar%2Bbaz',
    makeSpec()
  )
  t.true(queryItem.notCalled)
})

test.serial('decoded literal plus already in request', t => {
  queryString(
    [{ name: 'foo', value: 'bar+baz' }],
    'http://api.example.com?foo=bar%2Bbaz',
    makeSpec()
  )
  t.true(queryItem.notCalled)
})

test.serial('distinct query values are retained', t => {
  queryString(
    [{ name: 'foo', value: 'bar+baz' }],
    'http://api.example.com?foo=other',
    makeSpec()
  )
  t.true(queryItem.calledOnce)
})

test.serial('literal plus is distinct from a percent-encoded space', t => {
  queryString(
    [{ name: 'foo', value: 'bar+baz' }],
    'http://api.example.com?foo=bar%20baz',
    makeSpec()
  )
  t.true(queryItem.calledOnce)
  t.is(queryItem.firstCall.args[0].value, 'bar+baz')
})

test.serial('space and literal plus values remain distinct', t => {
  queryString(
    [
      { name: 'foo', value: 'bar baz' },
      { name: 'foo', value: 'bar+baz' },
    ],
    'http://api.example.com?foo=bar+baz',
    makeSpec()
  )
  t.true(queryItem.calledOnce)
  t.is(queryItem.firstCall.args[0].value, 'bar+baz')
})

test.serial('plus-encoded space after another value of the same name', t => {
  queryString(
    [
      { name: 'foo', value: 'other' },
      { name: 'foo', value: 'bar+baz.pdf' },
    ],
    'http://api.example.com?foo=other&foo=bar+baz.pdf',
    makeSpec()
  )
  t.true(queryItem.notCalled)
})
