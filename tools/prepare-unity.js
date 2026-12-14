import {readFileSync,writeFileSync} from 'node:fs'
import {layoutHall} from '../src/hall.js'
import {planTour} from '../src/gallery.js'
import {scenePlan} from '../src/scene.js'
const read = path => JSON.parse(readFileSync('public/'+path,'utf8'))
const exhibition = read('gallery.json')
const rooms = read(exhibition.space)
const tour = planTour(exhibition,rooms,read(exhibition.collection))
const scene = scenePlan(layoutHall(rooms,tour),tour,exhibition.title)
writeFileSync('unity/Exhibition.json',JSON.stringify(scene,null,2)+'\n')
