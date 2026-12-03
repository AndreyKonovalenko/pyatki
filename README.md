# how to use

npx start -- --method=get_company_card --inn=7700000001 npm run card -- --inn=7700000001

add cli inn argument as array of inn

# dev machine
git checkout master
git status                                  # clean of files that should ship
git tag -a v1.1.0 -m "Release v1.1.0"
git push origin master
git push origin v1.1.0


# jail
git fetch --tags origin
git checkout tags/v1.1.0
git describe --tags                         # → v1.1.0
# restart service