"""Deploy: zavuch sees full district readiness/activity table, own school highlighted."""
import paramiko, os

HOST = '169.58.154.191'
KEY = os.path.expanduser(r'~\.ssh\deploy_key')
ROOT = '/var/www/maorif_zafarobod'

FILES = [
    ('portal/views.py', f'{ROOT}/portal/views.py'),
    ('portal/templates/portal/school_readiness_rating.html',
     f'{ROOT}/portal/templates/portal/school_readiness_rating.html'),
    ('portal/templates/portal/base.html',
     f'{ROOT}/portal/templates/portal/base.html'),
]

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username='root', key_filename=KEY, timeout=20)

# 1) backups first
cmd = ' && '.join(f"cp -n {r} {r}.bak" for _, r in FILES) + ' && echo bak-ok'
_, out, err = ssh.exec_command(cmd)
print('backup:', out.read().decode().strip(), err.read().decode().strip())

# 2) upload
sftp = ssh.open_sftp()
for local, remote in FILES:
    sftp.put(local, remote)
    print('uploaded', remote)
sftp.close()

# 3) graceful reload gunicorn
_, out, _ = ssh.exec_command(
    "MAINPID=$(systemctl show -p MainPID --value gunicorn); "
    "kill -HUP $MAINPID; sleep 3; "
    "systemctl is-active gunicorn; "
    "curl -s -o /dev/null -w 'home:%{http_code} ' http://127.0.0.1/; "
    "curl -s -o /dev/null -w 'rating:%{http_code}\\n' "
    "-b /tmp/django_cookie http://127.0.0.1/school-readiness-rating/ || true")
print(out.read().decode())

ssh.close()
print('deploy done')
