# how to use

npx start -- --method=get_company_card --inn=7700000001 npm run card -- --inn=7700000001

add cli inn argument as array of inn


# 1. Make sure master is the state you want to ship
git checkout master
git status                     # commit anything that should ship (untracked files that belong in the release)
git log --oneline -5

# 2. Create the annotated tag on master's HEAD
git tag -a v1.1.0 -m "Release v1.1.0"

# 3. Verify the message is stored
git show v1.1.0
git cat-file -t v1.1.0         # → tag (annotated)

# 4. Push master FIRST, then the tag
git push origin master
git push origin v1.1.0
# or in one command: git push origin master v1.1.0



cd /usr/home/user/apps/app

# 1. Pull the new tag
git fetch --tags origin

# 2. Confirm it arrived
git tag -l "v1.*"              # → v1.0.0, v1.1.0
git ls-remote --tags origin | grep v1.1.0

# 3. Switch the deployment to the new tag (detached HEAD — correct)
git checkout tags/v1.1.0

# 4. Verify
git describe --tags            # → v1.1.0
git log --oneline -1           # → the release commit
git show v1.1.0                # → tag message "Release v1.1.0"

# 5. Reload/restart your service as needed