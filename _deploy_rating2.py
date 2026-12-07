"""Deploy: readiness activity tab uses school_norm_ranks (same metric as Фикрҳои волидон)."""
import paramiko, os

HOST = '169.58.154.191'
KEY = os.path.expanduser(r'~\.ssh\deploy_key')
ROOT = '/var/www/maorif_zafarobod'

FILES = [
    ('portal/views.py', f'{ROOT}/portal/views.py'),
    ('portal/teacher_rating.py', f'{ROOT}/portal/teacher_rating.py'),
    ('portal/templates/portal/school_readiness_rating.html',
     f'{ROOT}/portal/templates/portal/school_readiness_rating.html'),
]

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username='root', key_filename=KEY, timeout=20)

cmd = ' ; '.join(f"cp -n {r} {r}.bak2" for _, r in FILES) + ' ; echo bak-ok'
_, out, err = ssh.exec_command(cmd)
print('backup:', out.read().decode().strip(), err.read().decode().strip()[:200])

sftp = ssh.open_sftp()
for local, remote in FILES:
    sftp.put(local, remote)
    print('uploaded', remote)
sftp.close()

_, out, _ = ssh.exec_command(
    "MAINPID=$(systemctl show -p MainPID --value gunicorn); "
    "kill -HUP $MAINPID; sleep 3; systemctl is-active gunicorn; "
    "curl -s -o /dev/null -w 'home:%{http_code}\n' "
    "-H 'Host: maorif-zafarobod.tj' http://127.0.0.1/")
print(out.read().decode())
ssh.close()
print('deploy done')
