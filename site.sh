# Copies the app as it stands now to the test site.
rm -rf site/pulse-read && mkdir -p site/pulse-read && (cd /home/user/pulse-read && tar cf - --exclude=.git .) | tar xf - -C site/pulse-read
