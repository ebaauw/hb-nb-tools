// hb-nb-tools/lib/NbTool.js
// Copyright © 2020-2026 Erik Baauw. All rights reserved.
//
// Command line interface to Nuki bridge HTTP API.

import { CommandLineTool, CommandLineParser, UsageError, b, u } from 'hb-lib-tools/CommandLineTool'
import { JsonFormatter } from 'hb-lib-tools/JsonFormatter'
import { toHostString, toInt, toString } from 'hb-lib-tools/OptionParser'

import { NbClient } from 'hb-nb-tools/NbClient'
import { NbDiscovery } from 'hb-nb-tools/NbDiscovery'
import { NbListener } from 'hb-nb-tools/NbListener'

import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const defaultPackageJson = require('../package.json')
// import defaultPackageJson from '../package.json' with { type: 'json' }

const usage = {
  nb: `${b('nb')} [${b('-hVD')}] [${b('-H')} ${u('hostname')}[${b(':')}${u('port')}]] [${b('-T')} ${u('token')}] [${b('-E')} [${b('none')}|${b('hasedToken')}|${b('encryptedToken')}]] [${b('-t')} ${u('timeout')}] ${u('command')} [${u('argument')} ...]`,

  discover: `${b('discover')} [${b('-h')}]`,

  auth: `${b('auth')} [${b('-h')}]`,
  info: `${b('info')} [${b('-h')}]`,
  getlog: `${b('getlog')} [${b('-h')}]`,
  clearlog: `${b('clearlog')} [${b('-h')}]`,
  reboot: `${b('reboot')} [${b('-h')}]`,
  fwupdate: `${b('fwupdate')} [${b('-h')}]`,
  list: `${b('list')} [${b('-h')}]`,

  lockState: `${b('lockState')} [${b('-h')}] ${u('nukiId')} ${u('deviceType')}`,
  lock: `${b('lock')} [${b('-h')}] ${u('nukiId')} ${u('deviceType')}`,
  unlock: `${b('unlock')} [${b('-h')}] ${u('nukiId')} ${u('deviceType')}`,
  lockAction: `${b('lockAction')} [${b('-h')}] ${u('nukiId')} ${u('deviceType')} ${u('action')}`,

  eventlog: `${b('eventlog')} [${b('-hns')}]`,
  callbackList: `${b('callbackList')} [${b('-h')}]`,
  callbackRemove: `${b('callbackRemove')} [${b('-h')}] ${u('id')}`
}

const description = {
  nb: 'Command line interface to Nuki bridge HTTP API.',

  discover: 'Discover Nuki bridges.',

  auth: 'Obtain Nuki bridge token.',
  info: 'Get Nuki bridge info.',
  getlog: 'Get Nuki bridge log.',
  clearlog: 'Clear Nuki bridge log.',
  reboot: 'Reboot Nuki bridge.',
  fwupdate: 'Trigger a firmware update of the bridge and connected devices.',
  list: 'Get list of paired Nuki devices.',

  lockState: 'Refresh state from paired Nuki device.',
  lock: 'Lock paired Nuki device.',
  unlock: 'Unlock paired Nuki device.',
  lockAction: 'Send action to paired Nuki device.',

  eventlog: 'Add Nuki bridge subscription and listen for events.',
  callbackList: 'List Nuki bridge subscriptions.',
  callbackRemove: 'Remove Nuki bridge subscription.'
}

const help = {
  nb: `${description.nb}

Usage: ${usage.nb}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${b('-V')}, ${b('--version')}
  Print version and exit.

  ${b('-D')}, ${b('--debug')}
  Print debug messages for communication with Nuki bridge.

  ${b('-H')} ${u('hostname')}[${b(':')}${u('port')}], ${b('--host=')}${u('hostname')}[${b(':')}${u('port')}]
  Connect to Nuki bridge at ${u('hostname')}${b(':8080')} or ${u('hostname')}${b(':')}${u('port')}.
  You can also specify the hostname and port in the ${b('NB_HOST')} environment variable.

  ${b('-T')} ${u('token')}, ${b('--token=')}${u('token')}
  Use token ${u('token')} to connect to the Nuki bridge.
  You can also specify the token in the ${b('NB_TOKEN')} environment variable.

  ${b('-E')} [${b('none')}|${b('hasedToken')}|${b('encryptedToken')}], ${b('--encryption=')}[${b('none')}|${b('hasedToken')}|${b('encryptedToken')}]
  Use encryption method for communication with the Nuki bridge.
  The default is ${b('hashedToken')}.

  ${b('-t')} ${u('timeout')}
  Set timeout to ${u('timeout')} seconds instead of default ${b('5')}.

Commands:
  ${usage.discover}
  ${description.discover}

  ${usage.auth}
  ${description.auth}

  ${usage.info}
  ${description.info}

  ${usage.getlog}
  ${description.getlog}

  ${usage.clearlog}
  ${description.clearlog}

  ${usage.reboot}
  ${description.reboot}

  ${usage.fwupdate}
  ${description.fwupdate}

  ${usage.list}
  ${description.list}

  ${usage.lockState}
  ${description.lockState}

  ${usage.lock}
  ${description.lock}

  ${usage.unlock}
  ${description.unlock}

  ${usage.lockAction}
  ${description.lockAction}

  ${usage.eventlog}
  ${description.eventlog}

  ${usage.callbackList}
  ${description.callbackList}

  ${usage.callbackRemove}
  ${description.callbackRemove}

For more help, issue: ${b('nb')} ${u('command')} ${b('-h')}`,
  discover: `${description.discover}

Usage: ${usage.discover}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  auth: `${description.auth}

Usage: ${usage.auth}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  info: `${description.info}

Usage: ${usage.info}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  getlog: `${description.getlog}

Usage: ${usage.getlog}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  clearlog: `${description.clearlog}

Usage: ${usage.clearlog}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  reboot: `${description.reboot}

Usage: ${usage.reboot}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  fwupdate: `${description.fwupdate}

Usage: ${usage.fwupdate}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  list: `${description.list}

Usage: ${usage.list}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  lockState: `${description.lockState}

Usage: ${usage.lockState}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${u('nukiId')}
  The ID of the Nuki device (from ${b('nb list')}).

  ${u('deviceType')}
  The type of the Nuki device (from ${b('nb list')}):
    0: Smart Lock 1.0 or 2.0
    2: Opener
    3: Smart Door
    4: Smart Lock 3.0`,
  lock: `${description.lock}

Usage: ${usage.lock}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${u('nukiId')}
  The ID of the Nuki device (from ${b('nb list')}).

  ${u('deviceType')}
  The type of the Nuki device (from ${b('nb list')}):
    0: Smart Lock 1.0 or 2.0
    2: Opener
    3: Smart Door
    4: Smart Lock 3.0`,
  unlock: `${description.unlock}

Usage: ${usage.unlock}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${u('nukiId')}
  The ID of the Nuki device (from ${b('nb list')}).

  ${u('deviceType')}
  The type of the Nuki device (from ${b('nb list')}):
    0: Smart Lock 1.0 or 2.0
    2: Opener
    3: Smart Door
    4: Smart Lock 3.0`,
  lockAction: `${description.lockAction}

Usage: ${usage.lockAction}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${u('nukiId')}
  The ID of the Nuki device (from ${b('nb list')}).

  ${u('deviceType')}
  The type of the Nuki device (from ${b('nb list')}):
    0: Smart Lock 1.0 or 2.0
    2: Opener
    3: Smart Door
    4: Smart Lock 3.0

  ${u('action')}
  The action to send to the Nuki device:
      Smart Lock, Smart Door   Opener
    - ------------------------ -------------------------
    1 unlock                   activate rto
    2 lock                     deactivate rto
    3 unlatch                  electric strike actuation
    4 lock ‘n’ go              activate continuous mode
    5 lock ‘n’ go with unlatch deactivate continuous mode`,
  eventlog: `${description.eventlog}

Usage: ${usage.eventlog}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${b('-n')}, ${b('--noWhiteSpace')}
  Do not include spaces nor newlines in JSON output.

  ${b('-s')}, ${b('--service')}
  Do not output timestamps (useful when running as service).`,
  callbackList: `${description.callbackList}

Usage: ${usage.callbackList}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.`,
  callbackRemove: `${description.callbackRemove}

Usage: ${usage.callbackRemove}

Parameters:
  ${b('-h')}, ${b('--help')}
  Print this help and exit.

  ${u('id')}
  Remove callback with ID ${u('id')} (from ${b('nb callbackList')}).`
}

class NbTool extends CommandLineTool {
  constructor (packageJson) {
    super(packageJson ?? defaultPackageJson, { mode: 'command', debug: false })
    this.usage = usage.nb
  }

  parseArguments () {
    const parser = new CommandLineParser(this)
    const clargs = {
      options: {
        host: process.env.NB_HOST,
        logger: this,
        timeout: 5,
        token: process.env.NB_TOKEN
      }
    }
    parser
      .helpFlag('h', 'help', help.nb)
      .versionFlag('V', 'version')
      .debugFlag('D', 'debug')
      .option('H', 'host', (value) => {
        clargs.options.host = toHostString(value, { key: 'host', userInput: true })
      })
      .option('t', 'timeout', (value) => {
        clargs.options.timeout = toInt(value, { key: 'timeout', min: 1, max: 60, userInput: true })
      })
      .option('T', 'token', (value) => {
        clargs.options.token = toString(
          value, { key: 'token', nonEmpty: true, userInput: true }
        )
      })
      .option('E', 'encryption', (value) => {
        clargs.options.encryption = toString(
          value, { key: 'encryption', nonEmpty: true, userInput: true }
        )
        if (!['none', 'hashedToken', 'encryptedToken'].includes(clargs.options.encryption)) {
          throw new UsageError(`${value}: invalid encryption value`)
        }
      })
      .parameter('command', (value) => {
        if (usage[value] == null || typeof this[value] !== 'function') {
          throw new UsageError(`${value}: unknown command`)
        }
        clargs.command = value
      })
      .remaining((list) => { clargs.args = list })
      .parse()
    return clargs
  }

  async main () {
    try {
      this.usage = usage.nb
      const clargs = this.parseArguments()
      this.jsonFormatter = new JsonFormatter({ sortKeys: true })
      if (clargs.command === 'discover') {
        this.nbDiscovery = new NbDiscovery({
          logger: this,
          timeout: clargs.options.timeout
        })
      } else {
        if (clargs.options.host == null) {
          await this.fatal(`Missing host.  Set ${b('NB_HOST')} or specify ${b('-H')}.`)
        }
        if (clargs.command === 'auth') {
          clargs.options.timeout = 60
        }
        this.client = new NbClient(clargs.options)
        if (clargs.options.token == null && clargs.command !== 'auth') {
          let args = ''
          if (clargs.options.host !== process.env.NB_HOST) {
            args += ' -H ' + clargs.options.host
          }
          await this.fatal(
            `Missing token.  Set ${b('NB_TOKEN')} or specify ${b('-T')}.  Run ${b('nb' + args + ' auth')} to obtain the token.`
          )
        }
      }
      this.name = 'nb ' + clargs.command
      this.usage = `${b('nb')} ${usage[clargs.command]}`
      this.parser = new CommandLineParser(this)
      this.parser
        .helpFlag('h', 'help', help[clargs.command])
      await this[clargs.command](clargs.args)
    } catch (error) {
      await this.fatal(error)
    }
  }

  async discover (...args) {
    this.parser.parse(...args)
    const bridges = await this.nbDiscovery.discover()
    this.print(this.jsonFormatter.stringify(bridges))
  }

  async auth (...args) {
    this.parser.parse(...args)
    this.log('press button on Nuki bridge to obtain token')
    const token = await this.client.auth()
    this.print(token)
  }

  async info (...args) {
    this.parser.parse(...args)
    const response = await this.client.info()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async getlog (...args) {
    this.parser.parse(...args)
    const response = await this.client.getlog()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async clearlog (...args) {
    this.parser.parse(...args)
    const response = await this.client.clearlog()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async reboot (...args) {
    this.parser.parse(...args)
    const response = await this.client.reboot()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async fwupdate (...args) {
    this.parser.parse(...args)
    const response = await this.client.fwupdate()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async list (...args) {
    this.parser.parse(...args)
    const response = await this.client.list()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async lockState (...args) {
    let nukiId
    let deviceType
    this.parser
      .parameter('nukiId', (value) => {
        nukiId = toInt(value, { key: 'nukiId', min: 0, userInput: true })
      })
      .parameter('deviceType', (value) => {
        deviceType = toInt(value, { key: 'deviceType', min: 0, max: 4, userInput: true })
      })
      .parse(...args)
    const response = await this.client.lockState(nukiId, deviceType)
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async lock (...args) {
    let nukiId
    let deviceType
    this.parser
      .parameter('nukiId', (value) => {
        nukiId = toInt(value, { key: 'nukiId', min: 0, userInput: true })
      })
      .parameter('deviceType', (value) => {
        deviceType = toInt(value, { key: 'deviceType', min: 0, max: 4, userInput: true })
      })
      .parse(...args)
    const response = await this.client.lock(nukiId, deviceType)
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async unlock (...args) {
    let nukiId
    let deviceType
    this.parser
      .parameter('nukiId', (value) => {
        nukiId = toInt(value, { key: 'nukiId', min: 0, userInput: true })
      })
      .parameter('deviceType', (value) => {
        deviceType = toInt(value, { key: 'deviceType', min: 0, max: 4, userInput: true })
      })
      .parse(...args)
    const response = await this.client.unlock(nukiId, deviceType)
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async lockAction (...args) {
    let nukiId
    let deviceType
    let action
    this.parser
      .parameter('nukiId', (value) => {
        nukiId = toInt(value, { key: 'nukiId', min: 0, userInput: true })
      })
      .parameter('deviceType', (value) => {
        deviceType = toInt(value, { key: 'deviceType', min: 0, max: 4, userInput: true })
      })
      .parameter('action', (value) => {
        action = toInt(value, { key: 'action', min: 1, max: 5, userInput: true })
      })
      .parse(...args)
    const response = await this.client.lockAction(nukiId, deviceType, action)
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async destroy () {
    if (this.listener != null) {
      const response = await this.client.callbackList()
      for (const callback of response.jsonBody.callbacks) {
        if (callback.url === this._callbackUrl) {
          this.log(
            'Removing subscription %s for %s', callback.id, callback.url
          )
          try {
            await this.client.callbackRemove(callback.id)
          } catch (error) {
            this.error(error)
          }
        }
      }
      this.listener.removeClient(this.client)
    }
  }

  async eventlog (...args) {
    let noWhiteSpace = false
    let mode = 'daemon'
    this.parser
      .flag('n', 'noWhiteSpace', () => { noWhiteSpace = true })
      .flag('s', 'service', () => { mode = 'service' })
      .parse(...args)
    this.setOptions({ mode })
    const jsonFormatter = new JsonFormatter({ sortKeys: true, noWhiteSpace })

    this.listener = new NbListener()
    this.listener
      .on('error', (error) => { this.error(error) })
      .on('listening', (url) => {
        this.log('listening on %s', url)
      })
      .on('close', (url) => {
        this.log('closed %s', url)
      })
    this.client.on('event', (event) => {
      this.log('%s', jsonFormatter.stringify(event))
    })

    await this.client.init()
    this._callbackUrl = await this.listener.addClient(this.client)
    const response = await this.client.callbackAdd(this._callbackUrl)
    if (!response.jsonBody.success) {
      this.listener.removeClient(this.client)
      this.error(response.jsonBody.message)
    }
  }

  async callbackList (...args) {
    this.parser.parse(...args)
    const response = await this.client.callbackList()
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }

  async callbackRemove (...args) {
    let id
    this.parser
      .parameter('id', (value) => {
        id = toInt(value, { key: 'id', min: 0, userInput: true })
      })
      .parse(...args)
    const response = await this.client.callbackRemove(id)
    this.print(this.jsonFormatter.stringify(response.jsonBody))
  }
}

export { NbTool }
