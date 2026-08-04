// lib/algeria.ts — 69 wilayas + communes (2025)

export interface Wilaya {
  code: number
  nom: string
  communes: string[]
}

export const WILAYAS: Wilaya[] = [
  { code: 1, nom: 'Adrar', communes: ['Adrar','Aoulef','Timimoun','Reggane','Bordj Badji Mokhtar','Zaouiet Kounta','Aougrout','Tsabit','Charouine','Fenoughil','Tinerkouk','Deldoul','Sali','Akabli','Metarfa','Ouled Said','Timokten','Tit','In Zghmir'] },
  { code: 2, nom: 'Chlef', communes: ['Chlef','Ténès','Ech Cheliff','Boukadir','Beni Haoua','Sobha','Harchoun','Ouled Fares','Sidi Abderrahmane','Medjadja','El Hadjadj','Zeboudja','Beni Rached','Taougrite','Beni Bouattab','El Marsa','Oued Fodda','Ouled Ben Abdelkader','Chettia','Sidi Akkacha','Sendjas','Abou El Hassan','Ain Merane','Oued Goussine','Herenfa'] },
  { code: 3, nom: 'Laghouat', communes: ['Laghouat','Ksar El Hirane','Benoud','Gueltet Sidi Saad','Ain Madhi','Tadjemout','Kheneg','Hassi Delaa','Hassi R\'mel','Ain Sidi Ali','Beidha','Brida','El Ghicha','Hadj Mechri','Sebgag','Taouiala','Tadjrouna','El Houaita','Sidi Bouzid','Oued Morra','Oued M\'zi'] },
  { code: 4, nom: 'Oum El Bouaghi', communes: ['Oum El Bouaghi','Ain Beida','Ain M\'lila','Ain Fakroun','Meskiana','Souk Naamane','Sigus','Ain Diss','Fkirina','Rahia','El Fedjoudj Boughrara Saoudi','Behir Chergui','Ain Zitoun','Ouled Gacem','Ksar Sbahi','El Amiria','Ain Babouche','Bir Chouhada','El Djazia','Hanchir Toumghani','El Harmilia'] },
  { code: 5, nom: 'Batna', communes: ['Batna','Ain Touta','Barika','Merouana','Arris','N\'Gaous','Tazoult','Ras El Aioun','Seriana','Oued El Ma','Menaa','El Madher','Bouzina','Chemora','Oued Chaaba','Tigherghar','Boumagueur','Boulhilat','Ouled Si Slimane','Djerma','Bitam','Hidoussa','Ain Djasser','Ouyoun El Assafir','Zanat El Beida','Talkhamt','Lemsane'] },
  { code: 6, nom: 'Béjaïa', communes: ['Béjaïa','Amizour','Feraoun','Taourirt Ighil','Chelata','Akbou','Ighram','Amalou','Ighil Ali','Fenaïa Il Maten','Tizi N\'Berber','Beni Djellil','Boukhelifa','Tichy','Souk El Tenine','Melbou','Aokas','Beni Maouche','Oued Ghir','Kendira','Tala Hamza','Barbacha','Bejaia','El Kseur','Ouzellaguen','Sidi Aïch','Chemini','Adekar','Akfadou','Leflaye','Kherrata'] },
  { code: 7, nom: 'Biskra', communes: ['Biskra','Ouled Djellal','Sidi Okba','Tolga','Foughala','El Kantara','Zeribet El Oued','Ain Naga','Mchouneche','El Haouch','Chetma','Lioua','Lichana','Oumache','Branis','El Ghrous','Ain Zaatout','El Feidh','Djemorah','Besbes','Mziraa','Ourlal','Meziraa','Sidi Khaled'] },
  { code: 8, nom: 'Béchar', communes: ['Béchar','Kenadsa','Abadla','Beni Ounif','Lahmar','Igli','Taghit','Ouled Khoudir','El Ouata','Boukais','Meridja','Kerzaz','Timoudi','Oulad Khodeir'] },
  { code: 9, nom: 'Blida', communes: ['Blida','Boufarik','Larbaa','Meftah','Bougara','Chebli','Soumaa','Beni Tamou','Bouinan','Oued El Alleug','Ouled Yaich','Chrea','Ain Romana','El Affroun','Chiffa','Hammam Melouane','Ben Khelil','Souhane','Mouzaia','Oued Djer','Djouab','Benkhelil'] },
  { code: 10, nom: 'Bouira', communes: ['Bouira','Lakhdaria','M\'Chedallah','Sour El Ghouzlane','Ain Bessem','Bordj Okhriss','El Hachimia','Haizer','Kadiria','Aomar','Chorfa','Ath Mansour','El Adjiba','Dechmia','Ridane','Bouderbala','Dirah','El Mokrani','Saharidj','Mezdour','Ouled Rached','Taguedit','Taghzout','Bechloul','Boukram','Ain El Hadjar'] },
  { code: 11, nom: 'Tamanrasset', communes: ['Tamanrasset','In Salah','In Guezzam','Abalessa','Tazrouk','Ideles'] },
  { code: 12, nom: 'Tébessa', communes: ['Tébessa','Bir El Ater','Cheria','El Aouinet','Ain Zerga','Ouenza','El Ma Labiod','Hammamet','Safsaf El Ouesra','Bekkaria','Boukhadra','Ain El Karma','El Houidjbet','Bir Mokkadem','Guorriguer','Negrine','Stah Guentis','El Ogla','Morsott','Oum Ali','Thlidjene','Ogla M\'hara','Bir Dheheb'] },
  { code: 13, nom: 'Tlemcen', communes: ['Tlemcen','Ghazaouet','Maghnia','Nedroma','Sebdou','Bab El Assa','Marsa Ben M\'hidi','Remchi','El Gor','Ain Tallout','Beni Snous','Beni Boussaid','Ain Fezza','Ouled Mimoun','Amieur','Ain Youcef','Zenata','Bensekrane','Ain Nehala','Hennaya','Mansourah','Chetouane','Sabra','Souahlia','Terny','Sidi Medjahed','Sidi Abdelli','Aïn Ghoraba'] },
  { code: 14, nom: 'Tiaret', communes: ['Tiaret','Sougueur','Frenda','Mahdia','Ain Deheb','Medrissa','Mechraâ Sfa','Ain El Hadid','Oued Lili','Meghila','Guertoufa','Sidi Ali Mellal','Ain Kermes','Ksar Chellala','Rahouia','Bougara','Serghine','Nadorah','Sebaïne','Mellakou','Dahmouni','Zmalet El Emir Abdelkader','Sidi Bakhti','Hamadia','Chehaida','Tagdempt','Ain Dzarit','Djillali Ben Amar','Saneg'] },
  { code: 15, nom: 'Tizi Ouzou', communes: ['Tizi Ouzou','Azazga','Ain El Hammam','Draâ El Mizan','Draâ Ben Khedda','Bouzeguene','Larbaa Nath Irathen','Tigzirt','Azeffoun','Ouacif','Beni Douala','Beni Aissi','Beni Zmenzer','Iferhounene','Ath Zikki','Makouda','Timizart','Tizi Gheniff','Boghni','Frikat','Beni Yenni','Tizi Rached','Zekri','Abi Youcef','Ain Zaouia','M\'Kira','Ain Mahmoud','Tizi Ouzou','Ouaguenoun','Irdjen','Iloula Oumalou','Yakouren','Iflissen','Boudjima','Yatafene','Illilten','Beni Zikki'] },
  { code: 16, nom: 'Alger', communes: ['Alger Centre','Sidi M\'Hamed','El Madania','Belouizdad','Bab El Oued','Bologhine','Casbah','Oued Koriche','Birmandreis','El Biar','Bouzareah','Birkhadem','El Harrach','Baraki','Oued Smar','Bachdjerrah','Hussein Dey','Kouba','Bourouba','Dar El Beida','Bab Ezzouar','Ben Aknoun','Dely Ibrahim','Hammamet','Rais Hamidou','Djasr Kacentina','El Mouradia','Hydra','Mohammadia','Bordj El Kiffan','El Magharia','Ain Taya','Bordj El Bahri','El Marsa','Ain Benian','Staoueli','Zeralda','Mahelma','Rahmania','Souidania','Cheraga','Ouled Fayet','El Achour','Draria','Douera','Baba Hassen','Khraicia','Saoula'] },
  { code: 17, nom: 'Djelfa', communes: ['Djelfa','Ain Oussera','Msila','Messaad','Birine','Charef','Sidi Ladjel','Had Sahary','Guernini','Selmana','Ain Chouhada','Oum Laadham','Dar Chioukh','Charef','Zaccar','El Idrissia','Douis','Hassi Bahbah','Ain Maabed','Sed Rahal','Faidh El Botma','Bouira Lahdab','Tadmit','Moudjbara','El Azizia','Ain Fekka'] },
  { code: 18, nom: 'Jijel', communes: ['Jijel','El Milia','Taher','Ziama Mansouriah','El Aouana','Texenna','Djimla','Selma Ben Ziada','Chahna','El Ancer','Bouraoui Belhadef','Ouled Yahia Khedrouche','Boudria Ben Yadjis','Kaous','Ghebala','Settara','El Kennar Nouchfi','Ouled Rabah','Emir Abdelkader','Sidi Ma\'rouf','Chekfa','Erraguene','El Oudjana','Boucif Ouled Askeur'] },
  { code: 19, nom: 'Sétif', communes: ['Sétif','El Eulma','Ain Oulmane','Djemila','Ain Arnat','Ain Azel','Salah Bey','Ain Legraj','Ain Roua','Guidjel','El Ouricia','Bougaa','Hammam Guergour','Ain Lahdjar','Guenzet','Beni Aziz','Tizi N\'Bechar','Babor','Bousselam','Draa Kebila','Ain Sebt','Bouandas','Tachouda','Ait Tizi','Bellaa','Ain Oulmane','Bir El Arch','Beni Hocine','Tella','Ksar El Abtal','Ouled Addouane','Ain Abessa','Mezloug','Ain Kebira','Hammam Soukhna','Ouled Sabor','Beni Mouhli','Dehamcha','El Hamma','Bir Haddada','Guellel','Amoucha','Oued El Bared','Tizi Nbechar'] },
  { code: 20, nom: 'Saïda', communes: ['Saïda','Ain El Hadjar','Doui Thabet','Moulay Larbi','Ain Soltane','Relizane','Sidi Boubekeur','El Hassasna','Ouled Khaled','Youb','Hounet'] },
  { code: 21, nom: 'Skikda', communes: ['Skikda','El Harrouch','Collo','Ain Cherchar','Tamalous','Ben Azzouz','Azzaba','Ouled Attia','Zerdazas','Oum Toub','Ramdane Djamel','El Hadaik','Djendel Saadi Mohamed','Hamadi Krouma','Ain Zouit','El Marsa','Beni Bechir','Emdjez Edchich','Kerkera','Ouled Hebbal','Salah Bouchaour','Sidi Mezghiche'] },
  { code: 22, nom: 'Sidi Bel Abbès', communes: ['Sidi Bel Abbès','Ras El Ma','Telagh','Sidi Ali Benyoub','Sidi Lahcene','Sidi Brahim','Tessala','Ain El Berd','Sidi Khaled','Merine','Sidi Chaib','Ben Badis','Marhoum','Mostefa Ben Brahim','Ain Adden','Ain Tindamine','Oued Taourira','Moulay Slissen','El Hacaiba','Zerouala','Tenira','Amarnas','Mezaourou','Bir El Hammam'] },
  { code: 23, nom: 'Annaba', communes: ['Annaba','El Bouni','Ain Berda','El Hadjar','Berrahal','Chetaibi','Seraidi','Oued El Aneb','El Eulma','Treat'] },
  { code: 24, nom: 'Guelma', communes: ['Guelma','Bouchegouf','Héliopolis','Ain Makhlouf','Ain Ben Beida','Oued Zenati','Ain Sandel','Ras El Agba','Beni Mezline','Bordj Sabat','Ain Larbi','Medjez Sfa','Houari Boumediene','Nechmaya','Belkheir','Tamlouka','Ain Hessenia','Djeballah Khemissi'] },
  { code: 25, nom: 'Constantine', communes: ['Constantine','El Khroub','Hamma Bouziane','Ibn Ziad','Ain Abid','Zighoud Youcef','Didouche Mourad','Beni Hamidane','Ouled Rahmoun','Ain Smara','Messaoud Boudjriou'] },
  { code: 26, nom: 'Médéa', communes: ['Médéa','Berrouaghia','Tablat','El Omaria','Ain Boucif','Ksar El Boukhari','Aziz','El Aissaouia','Ouled Antar','Ain Ouksir','Draa Essamar','Rebaia','Beni Slimane','Ouled Hellal','Tamesguida','Chahbounia','Ouled Deide','Boghar','Oued Harbil','Si Mahdjoub','El Guelb El Kebir','Bir Ben Laabed','Sidi Zahar','Sidi Ziane','Ben Chitane','Ouamri','El Hamdania','Ouled Maaref','Mihoub','El Bouainan','Chellalat El Adhaouara','Seghouane'] },
  { code: 27, nom: 'Mostaganem', communes: ['Mostaganem','Ain Tedeles','Mesra','Sidi Ali','Achaâcha','Ain Boudinar','Sidi Lakhdar','Fornaka','El Hassiane','Mansourah','Bouguirat','Ain Sidi Cherif','Sirat','Ouled Maâllah','Tazgait','Kheir Eddine','Ain Nouissy','Ouled Boughalem','Saf Saf'] },
  { code: 28, nom: "M'Sila", communes: ["M'Sila",'Boussaada','Bou Saada','Ain El Melh','Magra','Sidi Aissa','Ain El Hadjel','Sidi Ameur','Ouled Mansour','El Houamed','Belaiba','Ouled Derradj','Ain Fares','Tamsa','Berhoum','Maadid','Bir Foda','El Hamel','Bir El Arch','Khoubana','Medjedel','Djebel Messaad','Chellal','Ain Errich'] },
  { code: 29, nom: 'Mascara', communes: ['Mascara','Tighennif','Mohammadia','Sig','El Bordj','Ain Fares','Matemore','Bou Hanifia','Oued El Abtal','Ain Farhane','Froha','El Ghomri','Maoussa','Ain Fekan','Beniane','Khalouia','El Keurt','Hachem','Ghriss','Nesmoth','Ferraguig','Sehailia','Zahana'] },
  { code: 30, nom: 'Ouargla', communes: ['Ouargla','Hassi Messaoud','Touggourt','El Hadjira','Ain Beida','El Borma','Taibet','Megarine','El Allia','Sidi Slimane','Blidet Amour','Tebesbest','Nezla','Zaouia El Abidia','Sidi Khouiled','N\'Goussa','Rouissat'] },
  { code: 31, nom: 'Oran', communes: ['Oran','Es Senia','Bir El Djir','Arzew','Bethioua','Ain El Turk','El Kerma','Mers El Kebir','Sidi Chami','Oued Tlelat','Tafraoui','Ain El Bia','Hassi Ben Okba','Ben Freha','Hassi Mefsoukh','Sidi Ben Yebka','Boufatis','Marsat El Hadjadj','Gdyel','El Braya'] },
  { code: 32, nom: 'El Bayadh', communes: ['El Bayadh','Rogassa','Boualem','Ain El Orak','Ghassoul','Brezina','Sidi Tifour','El Bnoud','Bougtob','Stitten','Cheguig','El Abiodh Sidi Cheikh','Sidi Slimane','Tousmouline','Krakda'] },
  { code: 33, nom: 'Illizi', communes: ['Illizi','Djanet','In Amenas','Debdeb'] },
  { code: 34, nom: 'Bordj Bou Arréridj', communes: ['Bordj Bou Arréridj','Ras El Oued','El Anseur','Bir Kasdali','Bordj Ghdir','Colla','Mansoura','Teniet En Nasr','El Main','El Achir','Ain Tesra','Tixter','Belimour','Medjana','Djaafra','Ain Taghrout','Hasnaoua','Ouled Sidi Brahim','Rabta','Tassameurt','Hidoussa','El Hamadia'] },
  { code: 35, nom: 'Boumerdès', communes: ['Boumerdès','Khemis El Khechna','Boudouaou','Isser','Bordj Menaïel','Timezrit','Tidjelabine','Naciria','Si Mustapha','Corso','Thénia','Beni Amrane','Dellys','Afir','Hamiz','Ammal','Ouled Moussa','Djinet','Larbatache','El Kharrouba','Chabet El Ameur','Ben Choud','Ain Taya','Souk El Had','Taourga'] },
  { code: 36, nom: 'El Tarf', communes: ['El Tarf','Annaba','Ben M\'Hidi','Besbes','Boutheldja','Chihani','Dréan','El Aïoun','El Kala','Hammam Beni Salah','Lac Noir','Oum Teboul','Raml Souk','Souarekh','Zerizer','Zitouna'] },
  { code: 37, nom: 'Tindouf', communes: ['Tindouf','Oum El Assel'] },
  { code: 38, nom: 'Tissemsilt', communes: ['Tissemsilt','Ain Dzarit','Theniet El Had','Khemisti','Bordj El Emir Abdelkader','Sidi Slimane','Sidi Abed','Larbaa','Lazharia','Beni Lahcene','Ouled Bessem','Ammari','Youssoufia','Bordj Bou Naama','Sidi Boutouchent','Melaab','Berechid'] },
  { code: 39, nom: 'El Oued', communes: ['El Oued','Guemar','Kouinine','Reguiba','Hamraia','Taghzout','Debila','Hassani Abdelkrim','Hassi Khalifa','Taleb Larbi','Douar El Ma','Sidi Aoun','Trifaoui','Magrane','Bayadha','Nakhla','Robbah','Oued El Alenda','Oued El Alenda','Still','Mrara','Sidi Amrane'] },
  { code: 40, nom: 'Khenchela', communes: ['Khenchela','Babar','Ain Touila','Kais','El Mahmel','Chechar','El Hamma','Tamza','Ouled Rechache','M\'Sara','Khirane','Djellal','Yabous','Ensigha','Bouhmama'] },
  { code: 41, nom: 'Souk Ahras', communes: ['Souk Ahras','Sedrata','Ain Zana','Bir Bouhouche','Mechroha','Sidi Fredj','Tiffech','Ouillen','Oum El Adhaim','Haddada','Khedara','Safel El Ouiden','Merahna','Ain Soltane','Ragouba','Drea','Ouled Driss','Ain Zana'] },
  { code: 42, nom: 'Tipaza', communes: ['Tipaza','Koléa','Hadjout','Bou Ismail','Cherchell','Damous','Gouraya','Ahmer El Ain','Nador','Ain Tagourait','Sidi Rached','Ain Benian','Sidi Ghiles','Bou Haroun','Meurad','Larhat','Sidi Semiane','Chaiba','Attatba','Bourkika','Khemisti'] },
  { code: 43, nom: 'Mila', communes: ['Mila','Chelghoum El Aïd','Ferdjioua','Telerghma','Ain Mellouk','El Mechira','Amira Arrers','Oued Athmania','Ain Tine','Sidi Merouane','Tadjenanet','El Ayadi Barbes','Ain Beida Harriche','Benyahia Abderrahmane','Oued Seguen','Rouached','Zeghaia','Ain Korcha','Grarem Gouga','Khoubri Bouanane','Bouhatem','Hamala','Tessala Lemtai'] },
  { code: 44, nom: 'Aïn Defla', communes: ['Ain Defla','El Attaf','Miliana','Khemis Miliana','El Abadia','Bordj Emir Khaled','Boumedfaa','Ain Torki','Ben Allal','Ain Lechiakh','Ain Ouchta','El Amra','Hammam Righa','Djendel','Ain Soltane','Tarik Ibn Ziad','Oued Chorfa','Hoceinia','Rouina','Mekhatria','Ain Benali','Ain Bouyahia','El Hassania','Barbouche','Bir Ould Khelifa','Sidi Lakhdar'] },
  { code: 45, nom: 'Naâma', communes: ['Naâma','Mecheria','Ain Sefra','Sfissifa','Tiout','Moghrar','Assela','Djeniene Bourezg','El Biod','Kasdir','Ain Ben Khelil'] },
  { code: 46, nom: 'Aïn Témouchent', communes: ['Ain Temouchent','Hammam Bou Hadjar','Ain El Arbaa','Sidi Safi','Ain Tolba','El Malah','Aghlal','Ain Kihal','Sidi Ben Adda','El Amria','El Emir Abdelkader','Ouled Kihal','Terga','Oulhassa Gheraba','Bouzedjar','Hassasna','Chaabat El Leham'] },
  { code: 47, nom: 'Ghardaïa', communes: ['Ghardaïa','Berriane','Guerrara','Zelfana','El Menia','Metlili','Bounoura','Dhayet Bend El Asbaa','Sebseb','El Atteuf','Mansoura'] },
  { code: 48, nom: 'Relizane', communes: ['Relizane','Mazouna','Ramka','El Matmar','Oued Rhiou','Yellel','Sidi M\'Hamed Ben Ali','Ain Tarik','Belaassel Bouzegza','Ouled Sidi Mihoub','Had Echkalla','Zemmoura','Hamri','Sidi Lazreug','Bendaoud','Djidiouia','El Hassi','Mendes','El Guettar','Ammi Moussa','Sidi M\'Hamed Ben Aouda','Lahlef','Kef El Ahmar'] },
  { code: 49, nom: 'Timimoun', communes: ['Timimoun','Ouled Said','Aougrout','Charouine','Fenoughil','Tinerkouk','Deldoul','Akabli','Metarfa'] },
  { code: 50, nom: 'Bordj Badji Mokhtar', communes: ['Bordj Badji Mokhtar','Timiaouine'] },
  { code: 51, nom: 'Ouled Djellal', communes: ['Ouled Djellal','Sidi Khaled','Ras El Miad','El Hadjeb','Doucen','Chaiba','Ech Chaiba'] },
  { code: 52, nom: 'Béni Abbès', communes: ['Béni Abbès','Beni Ikhlef','Timoudi','Kerzaz','Oulad Khodeir','El Ouata','Ouled Khoudir'] },
  { code: 53, nom: 'In Salah', communes: ['In Salah','In Ghar','Foggaret Ezzaouia'] },
  { code: 54, nom: 'In Guezzam', communes: ['In Guezzam','Tin Zaouatine'] },
  { code: 55, nom: 'Touggourt', communes: ['Touggourt','Temacine','Megarine','El Hadjira','Nezla','Tebesbest'] },
  { code: 56, nom: 'Djanet', communes: ['Djanet','Bordj El Haoues'] },
  { code: 57, nom: 'El M\'Ghaier', communes: ["El M'Ghaier",'Djamaa','Sidi Amrane','Still','Oum Touyour','Merrara'] },
  { code: 58, nom: 'El Meniaa', communes: ['El Meniaa','Hassi Gara','Berezga'] },
  { code: 59, nom: 'Aflou', communes: ['Aflou','Tadjrouna','El Houaita','Sidi Bouzid','Oued Morra'] },
  { code: 60, nom: 'Barika', communes: ['Barika','Oued El Ma','Djezar','Lemsen','Seggana'] },
  { code: 61, nom: 'Ksar Chellala', communes: ['Ksar Chellala','Rahouia','Meghila','Serghine','Nadorah'] },
  { code: 62, nom: 'Messaad', communes: ['Messaad','El Idrissia','Hassi Bahbah','Douis','Ain Maabed'] },
  { code: 63, nom: 'Aïn Oussera', communes: ['Ain Oussera','Birine','Sidi Ladjel','Had Sahary','Guernini'] },
  { code: 64, nom: 'Boussaâda', communes: ['Boussaada','Sidi Ameur','Ouled Mansour','El Houamed','Ain Fares'] },
  { code: 65, nom: 'El Abiodh Sidi Cheikh', communes: ['El Abiodh Sidi Cheikh','Bougtob','El Bnoud','Stitten','Cheguig'] },
  { code: 66, nom: 'El Kantara', communes: ['El Kantara','Ain Naga','Mchouneche','El Haouch','Chetma'] },
  { code: 67, nom: 'Bir El Ater', communes: ['Bir El Ater','Negrine','Ogla M\'hara','Bir Dheheb','El Ogla'] },
  { code: 68, nom: 'Ksar El Boukhari', communes: ['Ksar El Boukhari','Ouled Hellal','El Hamdania','Mihoub','Ben Chitane'] },
  { code: 69, nom: 'El Aricha', communes: ['El Aricha','Bab El Assa','Ain Fezza','Sidi Medjahed','Sidi Abdelli'] },
]

export const WILAYAS_SIMPLE = WILAYAS.map(w => ({ code: w.code, nom: w.nom }))

export function getCommunesByWilaya(wilayaNom: string): string[] {
  const wilaya = WILAYAS.find(w => w.nom === wilayaNom)
  return wilaya ? wilaya.communes : []
}

// Map constants
export const ALGERIA_CENTER: [number, number] = [28.0339, 1.6596]
export const ALGERIA_ZOOM = 5

// Cultures principales
export const CULTURES_PRINCIPALES = [
  'Blé dur', 'Blé tendre', 'Orge', 'Maïs', 'Sorgho',
  'Pomme de terre', 'Tomate', 'Oignon', 'Ail', 'Carotte',
  'Courgette', 'Poivron', 'Piment', 'Aubergine', 'Concombre',
  'Pastèque', 'Melon', 'Laitue', 'Chou', 'Navet',
  'Olivier', 'Figuier', 'Dattier', 'Agrumes', 'Vigne',
  'Abricotier', 'Pêcher', 'Prunier', 'Pommier', 'Poirier',
  'Grenadier', 'Amandier', 'Pistachier', 'Noyer',
  'Lentille', 'Pois chiche', 'Fève', 'Haricot',
  'Tournesol', 'Colza', 'Coton', 'Tabac',
  'Alfa', 'Jachère', 'Prairie', 'Autre',
]

// Types de miel
export const TYPES_MIEL = [
  'Miel de jujubier (Sidr)', 'Miel de thym', 'Miel de romarin',
  'Miel d\'eucalyptus', 'Miel d\'oranger', 'Miel de lavande',
  'Miel de cactus', 'Miel de montagne', 'Miel de forêt',
  'Miel de trèfle', 'Miel toutes fleurs', 'Miel de sapin',
  'Miel d\'acacia', 'Miel de tournesol', 'Autre',
]

// Races bovines
export const RACES_BOVINES = [
  'Locale (Cheurfa)', 'Brune de l\'Atlas', 'Kabyle',
  'Montbéliarde', 'Holstein', 'Frisonne', 'Charolaise',
  'Limousine', 'Blonde d\'Aquitaine', 'Normande',
  'Simmental', 'Tarentaise', 'Aubrac', 'Salers',
  'Ovin Ouled Djellal', 'Ovin Hamra', 'Ovin Rembi',
  'Ovin Taâdmit', 'Ovin D\'man', 'Caprin local',
  'Caprin Alpine', 'Caprin Saanen', 'Dromadaire', 'Autre',
]
