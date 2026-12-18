/*
 * Inicializador da versão portátil do SeguroCRM.
 * - Usa a porta 3000 (ou a próxima livre, até 3019) para evitar conflitos.
 * - Inicia o servidor e abre o navegador padrão quando o sistema responde.
 * - Defina SEGUROCRM_NO_BROWSER=1 para não abrir o navegador automaticamente.
 */
const net = require('net');
const { spawn } = require('child_process');

process.env.TZ = process.env.TZ || 'America/Sao_Paulo';

function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, '127.0.0.1');
  });
}

async function findPort(start) {
  for (let port = start; port < start + 20; port++) {
    if (await isPortFree(port)) return port;
  }
  throw new Error(`Nenhuma porta livre entre ${start} e ${start + 19}. Feche outros programas e tente novamente.`);
}

function openBrowser(url) {
  let cmd;
  let args;
  if (process.platform === 'win32') {
    cmd = 'cmd';
    args = ['/c', 'start', '', url];
  } else if (process.platform === 'darwin') {
    cmd = 'open';
    args = [url];
  } else {
    cmd = 'xdg-open';
    args = [url];
  }
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => {});
  child.unref();
}

async function waitReady(url, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return true;
    } catch (_) {
      /* servidor ainda subindo */
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return false;
}

(async () => {
  try {
    const preferred = Number(process.env.PORT) || 3000;
    const port = await findPort(preferred);
    process.env.PORT = String(port);

    if (port !== preferred) {
      console.log(`A porta ${preferred} esta em uso; usando a porta ${port}.`);
    }

    require('./server.js');

    const url = `http://localhost:${port}`;
    const ready = await waitReady(`http://127.0.0.1:${port}`, 20000);
    if (!ready) {
      console.log(`O servidor ainda nao respondeu. Acesse manualmente: ${url}`);
      return;
    }

    console.log(`\n  Acesse o SeguroCRM no navegador: ${url}`);
    if (process.env.SEGUROCRM_NO_BROWSER !== '1') {
      openBrowser(url);
      console.log('  O navegador sera aberto automaticamente.');
    }
    console.log('  Mantenha esta janela aberta enquanto usar o sistema. Para encerrar, feche-a.');
  } catch (err) {
    console.error('\nNao foi possivel iniciar o SeguroCRM:', err.message);
    process.exitCode = 1;
  }
})();
